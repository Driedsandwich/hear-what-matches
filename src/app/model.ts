import { planAudio, presentChart } from '../present/index.js';
import type { AudioPlan, ChartPresentation } from '../present/index.js';
import type { CheckResult } from '../core/types.js';
import type { EngineEvent } from '../engine/index.js';

export interface ChartView {
  presentation: ChartPresentation;
  audio: AudioPlan;
  marks: { index: number; x: number; y: number }[];
}

export interface Sample extends ChartView {
  id: string;
  title: string;
  image: string;
  valueAxisTitle?: string;
}

// Raw claims and checker diagnostics stay on this side of the view boundary.
export function toChartView(check: CheckResult, title?: string): ChartView {
  const presentation = presentChart(check, title);
  const audio = planAudio(check);
  const matched = new Map<string, number>();
  for (const [index, row] of presentation.rows.entries()) {
    if (row.status === 'match') matched.set(row.label, index);
  }
  // The checker only matches unique claimed labels. Look up each measured point
  // in the presentation's order, which can differ from the reader's order.
  const marks = check.rows.flatMap(row => {
    if (row.status !== 'match' || !row.measuredPoint) return [];
    const presented = presentChart({ ...check, rows: [row], missing: [] }).rows[0];
    const index = presented && matched.get(presented.label);
    const { x, y } = row.measuredPoint;
    return index !== undefined && Number.isFinite(x) && Number.isFinite(y) ? [{ index, x, y }] : [];
  });
  return { presentation, audio, marks };
}

export type Stage = 'ocr' | 'preflight' | 'model' | 'ai' | 'check';
export const stages: Readonly<Record<Stage, string>> = {
  ocr: 'Reading chart text',
  preflight: 'Inspecting the chart',
  model: 'Loading the AI model',
  ai: 'AI is reading the chart',
  check: 'Verifying points',
};

type Activity = {
  stage: Stage;
  rows: number;
  files: ReadonlyMap<string, number>;
};

export type AppState =
  | { kind: 'empty'; stopped?: boolean }
  | ({ kind: 'reading' | 'confirm' } & Activity)
  | { kind: 'ok' | 'none-verified' | 'refused'; chart: ChartView }
  | { kind: 'error'; message: string };

export type Notice =
  | { type: 'begin' }
  | { type: 'cancel' }
  | { type: 'ask' }
  | { type: 'allow' }
  | { type: 'stage'; stage: Stage }
  | { type: 'download'; file: string; received: number }
  | { type: 'rows'; count: number }
  | { type: 'result'; chart: ChartView }
  | { type: 'error'; message: string };

export function progressNotice(event: EngineEvent): Notice | undefined {
  switch (event.type) {
    case 'stage': return { type: 'stage', stage: event.stage };
    case 'backend': return { type: 'stage', stage: 'ai' };
    case 'row': return { type: 'rows', count: event.index + 1 };
    case 'download': return { type: 'download', file: event.file, received: event.received };
    case 'fallback': return undefined;
  }
}

export function transition(state: AppState, notice: Notice): AppState {
  switch (notice.type) {
    case 'begin': return { kind: 'reading', stage: 'ocr', rows: 0, files: new Map() };
    case 'cancel': return { kind: 'empty', stopped: true };
    case 'result': return { kind: notice.chart.audio.status, chart: notice.chart };
    case 'error': return { kind: 'error', message: notice.message };
  }
  if (state.kind === 'confirm' && notice.type === 'allow') {
    return { ...state, kind: 'reading', stage: 'model' };
  }
  if (state.kind !== 'reading') return state;
  switch (notice.type) {
    case 'ask': return { ...state, kind: 'confirm' };
    case 'stage': return state.stage === notice.stage ? state : { ...state, stage: notice.stage };
    case 'rows': return { ...state, rows: Math.max(state.rows, notice.count) };
    case 'download': return { ...state, files: new Map(state.files).set(notice.file, notice.received) };
    case 'allow': return state;
  }
}
