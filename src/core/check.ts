import { analyzeAxes } from './axes.js';
import { plotInk } from './ink.js';
import { measureInk } from './measure.js';
import { findFrame } from './raster.js';
import { labelKey } from './text.js';
import type { Axes, CheckedRow, CheckResult, Claim, ClaimRow, Mark, Raster, RefusalReason, Word } from './types.js';

// A pixel budget scales with the drawn value axis, including for cropped axes and
// high-DPI exports. Keep it small enough to prefer a missed match over a false one
// while allowing for stroke thickness, raster rounding and axis registration.
export const MATCH_FRACTION = 0.008;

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

function position(row: CheckedRow, mark: Mark, axes: Axes): void {
  row.measuredPoint = mark.point;
  row.measuredValue = mark.value;
  row.measuredLabel = mark.category.label;
  if (!Number.isFinite(row.row.value)) return;
  const projected = (row.row.value - axes.value.b) / axes.value.a;
  if (!Number.isFinite(projected)) return;
  row.claimedPoint = axes.kind === 'hbar' ?
    { x: projected, y: mark.category.pixel } : { x: mark.category.pixel, y: projected };
}

/** Analyze an image once when several proposed tables need to be checked. */
export function prepareCheck(raster: Raster, words: Word[]): (claim: Claim) => CheckResult {
  const frame = findFrame(raster);
  if (!frame) return claim => refused(claim, 'no-plot-frame');
  const ink = plotInk(raster, frame);
  const axes = analyzeAxes(raster, words, frame, ink);
  if (axes.status === 'refused') return claim => refused(claim, axes.reason);
  const marks = measureInk(axes, ink);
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

function compare(claim: Claim, axes: Axes, marks: Mark[]): CheckResult {
  const markLabels = marks.map(m => labelKey(m.category.label ?? ''));
  const claimLabels = claim.rows.map(r => labelKey(r.label));
  const labels = claimLabels.map(label => {
    if (!label) return -1;
    const i = markLabels.indexOf(label);
    return i === markLabels.lastIndexOf(label) && claimLabels.indexOf(label) === claimLabels.lastIndexOf(label) ? i : -1;
  });
  const observed = labels.filter(i => i >= 0);
  const ordered = [...observed].sort((a, b) => a - b);
  const used = new Set(observed);
  const horizontal = axes.kind === 'hbar';
  const span = horizontal ? axes.plot.x1 - axes.plot.x0 : axes.plot.y1 - axes.plot.y0;
  const complete = claim.rows.length === marks.length;
  let recognized = 0;
  const rows = claim.rows.map((row, index) => {
    const i = labels[index];
    const key = claimLabels[index];
    if (i < 0) {
      if (key && (markLabels.includes(key) || claimLabels.indexOf(key) !== claimLabels.lastIndexOf(key))) {
        return emptyRow(row, index, 'ambiguous-label');
      }
      const next = labels.slice(index + 1).find(n => n >= 0) ?? marks.length;
      const previous = recognized ? observed[recognized - 1] : -1;
      const result = emptyRow(row, index, 'unknown-label');
      const bounded = next - previous === 2 && (index === 0 || labels[index - 1] >= 0) &&
        (index === labels.length - 1 || labels[index + 1] >= 0);
      const slot = complete ? index : bounded ? previous + 1 : -1;
      if (slot >= 0 && marks[slot].category.label) {
        used.add(slot);
        position(result, marks[slot], axes);
        result.status = 'label-differs';
        result.reason = 'label-at-different-position';
      }
      return result;
    }
    const order = recognized++;
    const outOfPosition = complete ? i !== index :
      observed.slice(0, order).some(j => j > i) || observed.slice(order + 1).some(j => j < i);
    const mark = marks[complete ? index : outOfPosition ? ordered[order] : i];
    const result = emptyRow(row, index, undefined);
    position(result, mark, axes);
    if (outOfPosition) {
      result.reason = 'label-at-different-position';
      result.status = 'label-differs';
    } else if (!result.claimedPoint) {
      result.reason = 'invalid-value';
    } else if (!mark.point) {
      result.reason = mark.reason;
    } else {
      const error = horizontal ? Math.abs(result.claimedPoint.x - mark.point.x) :
        Math.abs(result.claimedPoint.y - mark.point.y);
      result.status = error <= MATCH_FRACTION * span ? 'match' : 'differs';
      if (result.status === 'differs') result.reason = 'value-outside-tolerance';
    }
    return result;
  });
  return { status: 'ok', axes, rows, missing: marks.filter((m, i) => m.point && !used.has(i)) };
}
