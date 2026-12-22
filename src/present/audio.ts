import type { CheckResult } from '../core/types.js';
import { chartRows } from './rows.js';

/** Seconds, hertz, normalized stereo pan, and unitless gain. */
export const audioSettings = {
  minFrequencyHz: 220,
  maxFrequencyHz: 1760,
  stepDuration: 0.32,
  minStepDuration: 0.18,
  startDelay: 0.01,
  /** Below 1, so every point is audible in either ear alone. */
  maxPan: 0.6,
  tone: { duration: 0.15, waveform: 'sine', gain: 0.17 },
  cue: { duration: 0.09, gain: 0.12, smoothing: 0 }, // Zero gives white noise.
  envelope: { attack: 0.008, release: 0.025 },
} as const;

interface EventTime {
  at: number;
  duration: number;
  pan: number;
}

export interface ToneEvent extends EventTime {
  kind: 'tone';
  frequencyHz: number;
}

export interface UnverifiedEvent extends EventTime {
  kind: 'unverified';
}

export type AudioEvent = ToneEvent | UnverifiedEvent;
export type AudioPlan =
  | { status: 'ok'; events: AudioEvent[] }
  | { status: 'refused' | 'none-verified'; events: [UnverifiedEvent] };

function cue(at: number, pan: number): UnverifiedEvent {
  return { kind: 'unverified', at, pan, duration: audioSettings.cue.duration };
}

export function planAudio(result: CheckResult): AudioPlan {
  if (result.status === 'refused') return { status: 'refused', events: [cue(0, 0)] };
  const rows = chartRows(result);
  // With nothing verified there is no shape to hear: one cue, like a refused chart.
  if (!rows.some(row => row.value !== null)) return { status: 'none-verified', events: [cue(0, 0)] };
  const axes = result.axes;
  const ticks = (axes?.value.ticks ?? []).map(tick => tick.value).filter(Number.isFinite);
  const low = Math.min(...ticks);
  const high = Math.max(...ticks);
  const span = high - low;
  const { minFrequencyHz, maxFrequencyHz, stepDuration, minStepDuration, tone } = audioSettings;
  const gaps = rows.slice(1).map(({ pixel }, i) => {
    const previous = rows[i].pixel;
    return pixel === undefined || previous === undefined ? 0 : pixel - previous;
  });
  const measured = gaps.filter(gap => gap > 0);
  const averageGap = measured.reduce((sum, gap) => sum + gap, 0) / measured.length;
  // Stretch the whole phrase if needed so even the shortest measured gap is audible.
  const secondsPerPixel = axes?.unevenCategories && measured.length
    ? Math.max(stepDuration / averageGap, minStepDuration / Math.min(...measured)) : 0;
  let at = 0;
  const events = rows.map(({ value }, i): AudioEvent => {
    if (i > 0) at += secondsPerPixel * gaps[i - 1] || stepDuration;
    const pan = rows.length === 1 ? 0 : audioSettings.maxPan * (2 * i / (rows.length - 1) - 1);
    if (value === null || span <= 0 || !Number.isFinite(span)) return cue(at, pan);
    const relativeValue = Math.max(0, Math.min(1, (value - low) / span));
    const frequencyHz = minFrequencyHz * (maxFrequencyHz / minFrequencyHz) ** relativeValue;
    return { kind: 'tone', at, pan, duration: tone.duration, frequencyHz };
  });
  return { status: 'ok', events };
}

/** The sound for a zero-based presented row, ready to play at time zero. */
export function audioForPoint(plan: AudioPlan, index: number): AudioEvent | undefined {
  const event = plan.status === 'ok' && Number.isInteger(index) ? plan.events[index] : undefined;
  return event ? { ...event, at: 0 } : undefined;
}
