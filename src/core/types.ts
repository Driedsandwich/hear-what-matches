export interface Raster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Word extends Box {
  text: string;
  conf: number;
}

export interface ClaimRow {
  label: string;
  value: number;
}

export interface Claim {
  title?: string;
  rows: ClaimRow[];
}

export interface Point {
  x: number;
  y: number;
}

export type ChartKind = 'vbar' | 'hbar' | 'line';

export interface Tick {
  pixel: number;
  value: number;
  text: string;
}

export interface Category {
  pixel: number;
  label: string | null;
}

export interface Axes {
  status: 'ok';
  plot: Box;
  kind: ChartKind;
  value: { a: number; b: number; ticks: Tick[] };
  categories: Category[];
  /** Shared origin of the bars, in the value-axis pixel coordinate. */
  baseline: number | null;
}

export type RefusalReason =
  | 'no-plot-frame'
  | 'logarithmic-axis'
  | 'multiple-value-axes'
  | 'nonlinear-value-axis'
  | 'insufficient-value-ticks'
  | 'stacked-or-multiple-series'
  | 'unsupported-mark-layout'
  | 'no-category-ticks';

export interface Refusal {
  status: 'refused';
  reason: RefusalReason;
}

export interface Mark {
  category: Category;
  point: Point | null;
  value: number | null;
  reason?: 'ambiguous-mark' | 'mark-not-visible';
}

export interface CheckedRow {
  index: number;
  row: ClaimRow;
  status: 'match' | 'differs' | 'label-differs' | 'unreadable';
  reason?:
    | RefusalReason
    | 'label-at-different-position'
    | 'unknown-label'
    | 'ambiguous-label'
    | 'invalid-value'
    | 'ambiguous-mark'
    | 'mark-not-visible'
    | 'value-outside-tolerance';
  measuredLabel: string | null;
  measuredValue: number | null;
  claimedPoint: Point | null;
  measuredPoint: Point | null;
}

export interface CheckResult {
  status: 'ok' | 'refused';
  reason?: RefusalReason;
  axes: Axes | null;
  rows: CheckedRow[];
  missing: Mark[];
}
