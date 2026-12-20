import { analyzeRaster } from './axes.js';
import { MATCH_FRACTION } from './budget.js';
import { measureInk } from './measure.js';
import { labelKey } from './text.js';
import type { Axes, CheckedRow, CheckResult, Claim, ClaimRow, Mark, Raster, RefusalReason, Word } from './types.js';

export { MATCH_FRACTION } from './budget.js';

function emptyRow(row: ClaimRow, index: number, reason: CheckedRow['reason']): CheckedRow {
  return {
    index, row, status: 'unreadable', reason,
    measuredLabel: null, measuredValue: null, claimedPoint: null, measuredPoint: null,
  };
}

function refused(claim: Claim, reason: RefusalReason): CheckResult {
  return {
    status: 'refused', reason, axes: null, missing: [],
    rows: claim.rows.map((row, index) => emptyRow(row, index, reason)),
  };
}

function position(row: CheckedRow, mark: Mark, axes: Axes, divisor: number): void {
  row.measuredPoint = mark.point;
  row.measuredValue = mark.value;
  row.measuredLabel = mark.category.label;
  if (!Number.isFinite(row.row.value)) return;
  const projected = (row.row.value / divisor - axes.value.b) / axes.value.a;
  if (!Number.isFinite(projected)) return;
  row.claimedPoint = axes.kind === 'hbar' ?
    { x: projected, y: mark.category.pixel } : { x: mark.category.pixel, y: projected };
}

/** Analyze an image once when several proposed tables need to be checked. */
export function prepareCheck(raster: Raster, words: Word[]): (claim: Claim) => CheckResult {
  const analysis = analyzeRaster(raster, words);
  if (!('axes' in analysis)) return claim => refused(claim, analysis.reason);
  const { axes, ink } = analysis;
  const marks = measureInk(axes, ink);
  if (marks.length && marks.every(mark => mark.reason === 'uncertain-mark')) {
    return claim => refused(claim, 'uncertain-marks');
  }
  if (marks.length && marks.every(mark => mark.reason === 'clipped-mark')) {
    return claim => refused(claim, 'clipped-mark');
  }
  return claim => {
    const ax = structuredClone(axes);
    const ms = structuredClone(marks);
    if (!listedBottomUp(claim, ax, ms)) return compare(claim, ax, ms);
    const result = compare({ ...claim, rows: [...claim.rows].reverse() }, ax, ms);
    result.rows = result.rows.reverse().map((row, index) => ({ ...row, index }));
    return result;
  };
}

export function check(raster: Raster, words: Word[], claim: Claim): CheckResult {
  return prepareCheck(raster, words)(claim);
}

/**
 * Plotting libraries often draw the first category of a horizontal bar chart at the bottom, and
 * readers then list the rows bottom to top. Accept that order only when every label that can be
 * located runs strictly upwards, so a partly shuffled table is still rejected.
 */
function listedBottomUp(claim: Claim, axes: Axes, marks: Mark[]): boolean {
  if (axes.kind !== 'hbar') return false;
  const markLabels = marks.map(m => labelKey(m.category.label ?? ''));
  const found = claim.rows.map(r => labelKey(r.label)).filter(Boolean)
    .map(label => markLabels.indexOf(label)).filter(i => i >= 0);
  return found.length >= 2 && found.every((place, i) => i === 0 || place < found[i - 1]);
}

/** Require a consistent unit across independently located, readable rows. */
function percentDivisor(claim: Claim, marks: Mark[], labels: number[], complete: boolean, tolerance: number): 1 | 100 | null {
  const aligned = complete && labels.every((i, index) => i < 0 || i === index);
  let fractions = 0;
  let percentages = 0;
  let unsupported = 0;
  for (const [i, row] of claim.rows.entries()) {
    const position = aligned ? i : complete && labels[i] !== i ? -1 : labels[i];
    const value = marks[position]?.value;
    if (value == null || !Number.isFinite(row.value)) {
      if (row.value !== 0) unsupported++;
      continue;
    }
    const native = Math.abs(value - row.value) <= tolerance;
    const scaled = Math.abs(value - row.value / 100) <= tolerance;
    if (native && !scaled) fractions++;
    if (scaled && !native) percentages++;
    if (!native && !scaled) unsupported++;
  }
  if (fractions && percentages) return null;
  return percentages >= 2 && unsupported === 0 ? 100 : 1;
}

function compare(claim: Claim, axes: Axes, marks: Mark[]): CheckResult {
  const markLabels = marks.map(m => labelKey(m.category.label ?? ''));
  const claimLabels = claim.rows.map(r => labelKey(r.label));
  const labels = claimLabels.map(label => {
    if (!label) return -1;
    const i = markLabels.indexOf(label);
    return i === markLabels.lastIndexOf(label) && claimLabels.indexOf(label) === claimLabels.lastIndexOf(label) ? i : -1;
  });
  const observed = labels.filter(i => i >= 0);
  const complete = claim.rows.length === marks.length;
  if (complete && observed.length >= 2 && marks.some(m => m.category.labelAlternatives?.length) &&
      labels.every((i, index) => i < 0 || i === index)) {
    const alternatives = marks.map(m => m.category.labelAlternatives?.map(labelKey) ?? []);
    for (const [index, key] of claimLabels.entries()) {
      if (labels[index] < 0 && key && !markLabels.includes(key) && claimLabels.indexOf(key) === claimLabels.lastIndexOf(key) &&
          alternatives[index].includes(key) && alternatives.filter(list => list.includes(key)).length === 1) {
        labels[index] = index;
      }
    }
  }
  const located = labels.filter(i => i >= 0);
  const ordered = [...located].sort((a, b) => a - b);
  const used = new Set(located);
  const horizontal = axes.kind === 'hbar';
  const span = horizontal ? axes.plot.x1 - axes.plot.x0 : axes.plot.y1 - axes.plot.y0;
  const tolerance = MATCH_FRACTION * span;
  const divisor = axes.value.percent ? percentDivisor(claim, marks, labels, complete, tolerance * Math.abs(axes.value.a)) : 1;
  let recognized = 0;
  const rows = claim.rows.map((row, index) => {
    const i = labels[index];
    const key = claimLabels[index];
    if (i < 0) {
      if (key && (markLabels.includes(key) || claimLabels.indexOf(key) !== claimLabels.lastIndexOf(key))) {
        return emptyRow(row, index, 'ambiguous-label');
      }
      const next = labels.slice(index + 1).find(n => n >= 0) ?? marks.length;
      const previous = recognized ? located[recognized - 1] : -1;
      const result = emptyRow(row, index, 'unknown-label');
      const bounded = next - previous === 2 && (index === 0 || labels[index - 1] >= 0) &&
        (index === labels.length - 1 || labels[index + 1] >= 0);
      const slot = complete ? index : bounded ? previous + 1 : -1;
      if (slot >= 0 && marks[slot].category.label) {
        used.add(slot);
        position(result, marks[slot], axes, divisor ?? 1);
        result.status = 'label-differs';
        result.reason = 'label-at-different-position';
      }
      return result;
    }
    const order = recognized++;
    const outOfPosition = complete ? i !== index :
      located.slice(0, order).some(j => j > i) || located.slice(order + 1).some(j => j < i);
    const mark = marks[complete ? index : outOfPosition ? ordered[order] : i];
    const result = emptyRow(row, index, undefined);
    position(result, mark, axes, divisor ?? 1);
    if (!outOfPosition && key !== markLabels[i]) {
      result.measuredLabel = mark.category.labelAlternatives?.find(label => labelKey(label) === key) ?? null;
    }
    if (outOfPosition) {
      result.reason = 'label-at-different-position';
      result.status = 'label-differs';
    } else if (!result.claimedPoint) {
      result.reason = 'invalid-value';
    } else if (!mark.point) {
      result.reason = mark.reason;
    } else if (divisor === null) {
      result.reason = 'mixed-percent-units';
    } else {
      const error = horizontal ? Math.abs(result.claimedPoint.x - mark.point.x) :
        Math.abs(result.claimedPoint.y - mark.point.y);
      result.status = error <= tolerance ? 'match' : 'differs';
      if (result.status === 'differs') result.reason = 'value-outside-tolerance';
    }
    return result;
  });
  return { status: 'ok', axes, rows, missing: marks.filter((m, i) => m.point && !used.has(i)) };
}
