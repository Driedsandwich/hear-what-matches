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
  /** Reading refined in an independently located tick cell. */
  registered?: boolean;
  /** Independent readings of the same glyphs, before looking at a claim. */
  alternatives?: string[];
  /** A second OCR reading constrained to numeric glyphs. */
  numericText?: string;
  numericConfidence?: number;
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
  labelAlternatives?: string[];
  /** Half-width of the category position estimate in pixels. */
  uncertainty?: number;
}

export interface Axes {
  status: 'ok';
  plot: Box;
  kind: ChartKind;
  value: {
    a: number;
    b: number;
    ticks: Tick[];
    /** Tick text explicitly uses percent signs. Values are fractions. */
    percent?: boolean;
    /** Half-width of the value-axis calibration estimate, in pixels. */
    uncertainty?: number;
    excludedTicks?: (Tick & { reason: 'off-axis' | 'low-confidence-ocr' })[];
  };
  categories: Category[];
  /** Shared origin of the bars, in the value-axis pixel coordinate. */
  baseline: number | null;
  /** Use the measured category positions when assigning timing in sonification. */
  unevenCategories?: boolean;
  /** Text exclusion boxes for an axis inferred without a registered frame. */
  textMasks?: Box[];
}

export type RefusalReason =
  | 'no-plot-frame'
  | 'no-readable-text'
  | 'logarithmic-axis'
  | 'multiple-value-axes'
  | 'nonlinear-value-axis'
  | 'insufficient-value-ticks'
  | 'stacked-or-multiple-series'
  | 'unsupported-mark-layout'
  | 'no-category-ticks'
  | 'uncertain-calibration'
  | 'uncertain-marks'
  | 'clipped-mark'
  | 'category-count-mismatch';

export interface Refusal {
  status: 'refused';
  reason: RefusalReason;
}

export interface Mark {
  category: Category;
  point: Point | null;
  value: number | null;
  reason?: 'ambiguous-mark' | 'mark-not-visible' | 'uncertain-mark' | 'clipped-mark';
  uncertainty?: number;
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
    | 'mixed-percent-units'
    | 'ambiguous-mark'
    | 'mark-not-visible'
    | 'uncertain-mark'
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
