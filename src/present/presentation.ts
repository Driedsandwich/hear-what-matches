import type { Axes, CheckResult } from '../core/types.js';
import { describeRefusal } from './messages.js';
import { chartRows } from './rows.js';
import type { ChartRow, PresentationStatus } from './rows.js';

export interface PresentedRow {
  label: string;
  /** A formatted, verified reading. A null cell has no value to read aloud. */
  value: string | null;
  status: PresentationStatus;
  verification: 'Verified' | 'Could not verify' | 'Not read by the AI';
  explanation: string;
}

export interface ChartPresentation {
  status: CheckResult['status'];
  title: string | null;
  rows: PresentedRow[];
  summary: string;
}

function valueFormatter(axis?: Axes['value']): Intl.NumberFormat {
  const scale = axis?.percent ? 100 : 1;
  const ticks = (axis?.ticks ?? []).map(tick => tick.value * scale).filter(Number.isFinite).sort((a, b) => a - b);
  const gaps = ticks.slice(1).map((value, i) => value - ticks[i]).filter(gap => gap > 0);
  const gap = Math.min(...gaps);
  // Show up to two extra places within a tick interval, without padding whole numbers.
  const digits = Number.isFinite(gap) ? Math.max(0, Math.ceil(2 - Math.log10(gap) - 1e-10)) : 2;
  return new Intl.NumberFormat('en', {
    style: axis?.percent ? 'percent' : 'decimal',
    maximumFractionDigits: Math.min(20, digits),
  });
}

type VerifiedRow = ChartRow & { value: number };

function describeExtremes(rows: VerifiedRow[], format: Intl.NumberFormat, kind?: Axes['kind']): string {
  // Say the value with its place, so a number-like item name is not heard as a value.
  const place = kind === 'line' ? 'at' : 'for';
  const values = rows.map(row => row.value);
  const high = Math.max(...values);
  const low = Math.min(...values);
  if (high === low) return `All verified points had the same value, ${format.format(high)}.`;
  const labels = (value: number) => {
    const names = rows.filter(row => row.value === value).map(row => row.label);
    if (names.length > 2) return `${names[0]} and ${names.length - 1} other items`;
    return names.join(' and ');
  };
  return `Highest verified value: ${format.format(high)} ${place} ${labels(high)}. Lowest verified value: ${format.format(low)} ${place} ${labels(low)}.`;
}

function describeTrend(rows: ChartRow[]): string | undefined {
  let best: { start: number; end: number; direction: number } | undefined;
  let start = 0;
  let direction = 0;
  for (let end = 1; end < rows.length; end++) {
    const previous = rows[end - 1];
    const current = rows[end];
    const adjacent = previous.category !== undefined && current.category === previous.category + 1;
    const change = adjacent && previous.value !== null && current.value !== null
      ? Math.sign(current.value - previous.value) : 0;
    if (change !== direction || change === 0) start = end - 1;
    direction = change;
    if (change && (!best || end - start > best.end - best.start)) best = { start, end, direction };
  }
  if (best) {
    const verb = best.direction > 0 ? 'rose' : 'fell';
    return `Verified values ${verb} from the point at ${rows[best.start].label} to the point at ${rows[best.end].label}.`;
  }
}

function describeNoneVerified(rows: ChartRow[]): string {
  if (!rows.length) return 'No points could be read from the chart. Try a sharper image, or try another chart.';
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.explanation, (counts.get(row.explanation) ?? 0) + 1);
  const [common] = [...counts].sort((a, b) => b[1] - a[1])[0];
  const points = rows.length === 1 ? 'the 1 point' : `the ${rows.length} points`;
  return `None of ${points} could be checked against the chart. Most often: ${common} Try a sharper image, or try another chart.`;
}

export function presentChart(result: CheckResult, title?: string | null): ChartPresentation {
  const entries = chartRows(result);
  const format = valueFormatter(result.axes?.value);
  const rows = entries.map((row): PresentedRow => ({
    label: row.label,
    value: row.value === null ? null : format.format(row.value),
    status: row.status,
    verification: row.status === 'match' ? 'Verified' : row.status === 'missing' ? 'Not read by the AI' : 'Could not verify',
    explanation: row.explanation,
  }));
  const heading = title?.trim() || null;
  if (result.status === 'refused') {
    return { status: result.status, title: heading, rows, summary: describeRefusal(result.reason) };
  }
  const checked = entries.filter((row): row is VerifiedRow => row.value !== null);
  if (!checked.length) return { status: result.status, title: heading, rows, summary: describeNoneVerified(entries) };
  const sentences = [`Verified ${checked.length} of ${rows.length} ${rows.length === 1 ? 'point' : 'points'}.`];
  if (checked.length > 1) {
    sentences.push(describeExtremes(checked, format, result.axes?.kind));
    // The extremes cover verified points only; a listener cannot see that the real peak may be elsewhere.
    const open = rows.length - checked.length;
    if (open) sentences.push(`The ${open === 1 ? 'unverified point' : `${open} unverified points`} may be higher or lower.`);
  }
  const trend = result.axes?.kind === 'line' ? describeTrend(entries) : undefined;
  if (trend) sentences.push(trend);
  return { status: result.status, title: heading, rows, summary: sentences.join(' ') };
}
