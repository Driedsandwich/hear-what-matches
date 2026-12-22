import { labelKey } from '../core/text.js';
import type { Axes, CheckedRow, CheckResult } from '../core/types.js';
import { describeRow } from './messages.js';

export type PresentationStatus = CheckedRow['status'] | 'missing';

export interface ChartRow {
  label: string;
  status: PresentationStatus;
  explanation: string;
  value: number | null;
  pixel?: number;
  category?: number;
}

/** OCR sometimes reads an axis line as a stroke beside the name. Drop it from the shown name. */
function readName(text: string | null | undefined): string {
  return (text ?? '').replace(/^[\s|¦_~]+|[\s|¦_~]+$/gu, '');
}

function verifiedValue(row: CheckedRow, axes: Axes | null): number | null {
  const value = row.row.value;
  if (row.status !== 'match' || !Number.isFinite(value)) return null;
  if (!axes?.value.percent || !row.claimedPoint) return value;
  // The checker projects the claim after choosing a unit for the entire table.
  const coordinate = axes.kind === 'hbar' ? row.claimedPoint.x : row.claimedPoint.y;
  const projected = axes.value.a * coordinate + axes.value.b;
  return Math.abs(projected - value / 100) < Math.abs(projected - value) ? value / 100 : value;
}

/** The table and audio use the same order and the same checked values. */
export function chartRows(result: CheckResult): ChartRow[] {
  // A refused chart is refused before the AI reads it, so it has no rows to show.
  if (result.status === 'refused') return [];

  const { axes } = result;
  const categories = [...(axes?.categories ?? [])].sort((a, b) => a.pixel - b.pixel);
  const categoryByPixel = new Map(categories.map((category, i) => [category.pixel, i]));
  const rows = result.rows.map((row, i): ChartRow => {
    // Only a matched row's name was checked against the chart. Otherwise use the
    // name read from the image itself, never the AI's unchecked name.
    const shown = row.status === 'match' ? row.row.label.trim() : readName(row.measuredLabel);
    const label = shown || `Item ${i + 1}`;
    const point = row.measuredPoint ?? row.claimedPoint;
    const key = labelKey(row.row.label);
    const byLabel = key ? categories.filter(category =>
      category.label !== null && labelKey(category.label) === key) : [];
    const pixel = (axes?.kind === 'hbar' ? point?.y : point?.x) ??
      (byLabel.length === 1 ? byLabel[0].pixel : undefined);
    const value = verifiedValue(row, axes);
    const explanation = row.status === 'match' && value === null
      ? 'The reading did not give a usable number.' : describeRow(row);
    return {
      label, value, explanation, pixel,
      status: row.status === 'match' && value === null ? 'unreadable' : row.status,
      category: pixel === undefined ? undefined : categoryByPixel.get(pixel),
    };
  });
  const located = rows.flatMap(row => row.pixel === undefined ? [] : [row.pixel]);
  const bottomUp = axes?.kind === 'hbar' && (located[0] ?? 0) > (located.at(-1) ?? 0);
  const entries = rows.map((row, i) => {
    const fallback = rows.length === categories.length ? categories[bottomUp ? rows.length - 1 - i : i].pixel : undefined;
    return { ...row, pixel: row.pixel ?? fallback };
  });
  for (const { category } of result.missing) {
    entries.push({
      label: readName(category.label) || 'Unnamed chart item',
      status: 'missing',
      explanation: 'The checker found this item in the chart.',
      value: null,
      pixel: category.pixel,
      category: categoryByPixel.get(category.pixel),
    });
  }
  return entries.sort((a, b) => (a.pixel ?? Infinity) - (b.pixel ?? Infinity));
}
