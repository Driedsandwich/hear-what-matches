import { barFringe, plotInk, rectangular, substantial } from './ink.js';
import type { Component, PlotInk } from './ink.js';
import { findFrame, median, validRaster } from './raster.js';
import type { Frame, Side } from './raster.js';
import { inferLayout, unevenCategories } from './layout.js';
import { regression, validWords } from './calibration.js';
import { MATCH_FRACTION } from './budget.js';
import { addCategoryReadings } from './category-text.js';
import { parseTick } from './text.js';
import type { Axes, Category, Raster, Refusal, RefusalReason, Word } from './types.js';

interface PositionedLabel {
  pixel: number;
  text: string | null;
}

function alongX(side: Side): boolean {
  return side === 'top' || side === 'bottom';
}

function sideWords(raster: Raster, frame: Frame, words: Word[], side: Side): Word[] {
  const { plot } = frame;
  const horizontal = alongX(side);
  const extent = horizontal ? raster.height : raster.width;
  return words.filter(w => {
    if (!w.text.trim() || !Number.isFinite(w.conf) || w.conf < 0 ||
        ![w.x0, w.x1, w.y0, w.y1].every(Number.isFinite) ||
        w.x0 < 0 || w.y0 < 0 || w.x1 > raster.width || w.y1 > raster.height ||
        w.x1 <= w.x0 || w.y1 <= w.y0) return false;
    const position = horizontal ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
    const start = horizontal ? plot.x0 : plot.y0;
    const end = horizontal ? plot.x1 : plot.y1;
    if (position < start - 3 || position > end + 3) return false;
    const gap = side === 'left' ? plot.x0 - w.x1 : side === 'right' ? w.x0 - plot.x1 :
      side === 'top' ? plot.y0 - w.y1 : w.y0 - plot.y1;
    return gap >= 1 && gap <= extent * 0.075;
  });
}

function positionedLabels(raster: Raster, frame: Frame, words: Word[], side: Side, category = false): PositionedLabel[] {
  let candidates = sideWords(raster, frame, words, side);
  const horizontal = alongX(side);
  const center = (w: Word) => horizontal ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
  if (horizontal && candidates.length) {
    const gap = (w: Word) => side === 'bottom' ? w.y0 - frame.plot.y1 : frame.plot.y0 - w.y1;
    const near = Math.min(...candidates.map(gap));
    const height = median(candidates.map(w => w.y1 - w.y0));
    candidates = candidates.filter(w => gap(w) <= near + Math.max(3, height * 0.63));
  }
  const ticks = frame.ticks[side];
  if (!ticks.length) {
    return candidates.map(w => ({ pixel: center(w), text: w.text.trim() }))
      .sort((a, b) => a.pixel - b.pixel);
  }
  if (category && ticks.length >= 4) {
    const start = horizontal ? frame.plot.x0 : frame.plot.y0;
    const end = horizontal ? frame.plot.x1 : frame.plot.y1;
    const pitch = (ticks.at(-1)! - ticks[0]) / (ticks.length - 1);
    const edgeTolerance = Math.max(3, (end - start) * 0.004);
    if (Math.abs(ticks[0] - start) <= edgeTolerance &&
        Math.abs(ticks.at(-1)! - end) <= edgeTolerance &&
        ticks.every((p, i) => i === 0 || Math.abs(p - ticks[i - 1] - pitch) <= edgeTolerance)) {
      const groups = ticks.slice(1).map(() => [] as Word[]);
      for (const word of candidates) {
        const i = Math.floor((center(word) - ticks[0]) / pitch);
        if (groups[i] && Math.abs(center(word) - (ticks[i] + ticks[i + 1]) / 2) <= pitch * 0.36) {
          groups[i].push(word);
        }
      }
      // Some category axes draw ticks at band boundaries. Use the midpoint only
      // when OCR independently locates a label in every band.
      if (groups.every(group => group.length) && groups.flat().length === candidates.length) {
        return groups.map((group, i) => ({
          pixel: (ticks[i] + ticks[i + 1]) / 2,
          text: group.sort((a, b) => a.x0 - b.x0).map(word => word.text.trim()).join(' '),
        }));
      }
    }
  }
  const groups = ticks.map(() => [] as Word[]);
  for (const w of candidates) {
    const position = center(w);
    let closest = 0;
    for (let i = 1; i < ticks.length; i++) {
      if (Math.abs(ticks[i] - position) < Math.abs(ticks[closest] - position)) closest = i;
    }
    const gap = Math.min(ticks[closest] - (ticks[closest - 1] ?? -Infinity),
      (ticks[closest + 1] ?? Infinity) - ticks[closest]);
    const maxDrift = (horizontal ? raster.width : raster.height) * (horizontal ? 0.04 : 0.023);
    if (Math.abs(ticks[closest] - position) <= Math.min(gap * 0.48, maxDrift)) groups[closest].push(w);
  }
  return ticks.map((pixel, i) => ({
    pixel,
    text: groups[i].sort((a, b) => a.x0 - b.x0).map(w => w.text.trim()).join(' ') || null,
  }));
}

function fit(labels: PositionedLabel[], span: number, registered: boolean): Axes['value'] | Refusal {
  const parsed = labels.map(l => l.text === null ? null : parseTick(l.text));
  const ticks = labels.flatMap(({ pixel, text }, i) =>
    text !== null && parsed[i] ? [{ pixel, value: parsed[i].value, text }] : []);
  if (ticks.length < 3) return refuse('insufficient-value-ticks');
  if (parsed.some(t => t === null) || new Set(parsed.map(t => t?.percent)).size !== 1 ||
      new Set(ticks.map(t => t.value)).size !== ticks.length) return refuse('nonlinear-value-axis');
  const { a, b } = regression(ticks);
  if (!Number.isFinite(a) || a === 0 || ticks.at(-1)!.pixel - ticks[0].pixel < span * 0.24) {
    return refuse('nonlinear-value-axis');
  }
  const residual = Math.max(...ticks.map(t => Math.abs((t.value - b) / a - t.pixel)));
  const limit = registered ? Math.max(0.85, span * 0.0018) : Math.max(1.6, span * 0.004);
  if (residual > limit) return refuse('nonlinear-value-axis');
  const uncertainty = residual + (registered ? 0.45 : 0.95);
  if (uncertainty > span * MATCH_FRACTION) return refuse('uncertain-calibration');
  return { a, b, ticks, uncertainty, percent: parsed[0]?.percent };
}

function barBaseline(rectangles: Component[], frame: Frame, horizontal: boolean): number | null {
  const pairs = rectangles.map(c => horizontal ? [c.x0 - 0.5, c.x1 + 0.5] : [c.y0 - 0.5, c.y1 + 0.5]);
  const candidates = pairs.flat();
  const span = horizontal ? frame.plot.x1 - frame.plot.x0 : frame.plot.y1 - frame.plot.y0;
  const allowance = Math.max(2, span * 0.005);
  const ranked = candidates.map(pixel => ({
    pixel,
    errors: pairs.map(pair => Math.min(...pair.map(p => Math.abs(p - pixel)))),
  })).filter(c => c.errors.every(e => e <= allowance))
    .sort((a, b) => a.errors.reduce((s, e) => s + e, 0) - b.errors.reduce((s, e) => s + e, 0));
  if (!ranked.length) return null;
  const origin = ranked[0].pixel;
  if (ranked.some(c => Math.abs(c.pixel - origin) > allowance)) {
    const edge = horizontal ? frame.plot.x0 : frame.plot.y1;
    const anchored = ranked.find(c => Math.abs(c.pixel - edge) <= allowance);
    return anchored?.pixel ?? null;
  }
  return origin;
}

function barsAtCategories(rectangles: Component[], categories: Category[], frame: Frame, horizontal: boolean): boolean {
  const plotSpan = horizontal ? frame.plot.y1 - frame.plot.y0 : frame.plot.x1 - frame.plot.x0;
  const used = new Set<number>();
  for (const c of rectangles) {
    const p = horizontal ? (c.y0 + c.y1) / 2 : (c.x0 + c.x1) / 2;
    const errors = categories.map(t => Math.abs(p - t.pixel));
    const index = errors.indexOf(Math.min(...errors));
    if (index < 0 || errors[index] > Math.max(1.6, plotSpan * 0.011) || used.has(index)) return false;
    used.add(index);
  }
  return true;
}

function refuse(reason: RefusalReason): Refusal {
  return { status: 'refused', reason };
}

function croppedCategories(raster: Raster, words: Word[], axes: Axes): boolean {
  return words.some(w => axes.kind === 'hbar' ?
    w.x0 === 0 && w.x1 <= axes.plot.x0 && w.y0 >= axes.plot.y0 && w.y1 <= axes.plot.y1 :
    w.y1 === raster.height && w.y0 >= axes.plot.y1 && w.x0 >= axes.plot.x0 && w.x1 <= axes.plot.x1);
}

export function readAxes(raster: Raster, words: Word[]): Axes | Refusal {
  const result = analyzeRaster(raster, words);
  return 'axes' in result ? result.axes : result;
}

export function analyzeRaster(raster: Raster, words: Word[]): { axes: Axes; ink: PlotInk } | Refusal {
  if (!validRaster(raster)) return refuse('no-plot-frame');
  const valid = validWords(raster, words);
  if (!valid.length) return refuse('no-readable-text');
  if (valid.some(w => /\b(?:log(?:arithmic)?[ -]+(?:scale|axis))\b/i.test(w.text))) return refuse('logarithmic-axis');
  const frame = findFrame(raster);
  let registered: Refusal | undefined;
  if (frame && frame.ticks.left.length >= 2 && frame.ticks.bottom.length >= 2) {
    const ink = plotInk(raster, frame);
    const refined = valid.some(w => w.registered) ? valid.filter(w => w.registered) : valid;
    const axes = analyzeAxes(raster, refined, frame, ink);
    if (axes.status === 'ok' && croppedCategories(raster, valid, axes)) return refuse('no-category-ticks');
    if (axes.status === 'ok' && axes.categories.every(c => c.label !== null)) {
      addCategoryReadings(raster, valid, axes);
      return { axes, ink };
    }
    if (axes.status === 'refused') {
      if (axes.reason === 'multiple-value-axes' || axes.reason === 'clipped-mark') return axes;
      registered = axes;
    }
  }
  const layout = inferLayout(raster, valid, frame);
  if ('axes' in layout) {
    if (croppedCategories(raster, valid, layout.axes)) return refuse('no-category-ticks');
    addCategoryReadings(raster, valid, layout.axes);
    return layout;
  }
  if (registered && (layout.reason === 'unsupported-mark-layout' || layout.reason === 'stacked-or-multiple-series')) {
    return registered;
  }
  return layout;
}

export function analyzeAxes(raster: Raster, words: Word[], frame: Frame, ink: PlotInk): Axes | Refusal {
  const { plot } = frame;
  if (words.some(w => /\b(?:log(?:arithmic)?[ -]+(?:scale|axis))\b/i.test(w.text))) {
    return refuse('logarithmic-axis');
  }
  for (const side of ['right', 'top'] as const) {
    const secondary = positionedLabels(raster, frame, words, side);
    if (frame.ticks[side].length >= 2 && secondary.filter(l => l.text && parseTick(l.text)).length >= 2) {
      return refuse('multiple-value-axes');
    }
  }
  const verticalCategories = positionedLabels(raster, frame, words, 'bottom', true)
    .map(l => ({ pixel: l.pixel, label: l.text }));
  const horizontalCategories = positionedLabels(raster, frame, words, 'left', true)
    .map(l => ({ pixel: l.pixel, label: l.text }));
  const rectangles = ink.components.filter(c => rectangular(c, plot));
  const largeOther = ink.components.filter(c => substantial(c, plot) && !rectangles.includes(c) &&
    !rectangles.some(rectangle => barFringe(c, rectangle, raster, frame)));
  let kind: Axes['kind'];
  let baseline: number | null = null;
  if (rectangles.length) {
    if (largeOther.length) return refuse('stacked-or-multiple-series');
    const x = barBaseline(rectangles, frame, true);
    const y = barBaseline(rectangles, frame, false);
    const isH = x !== null && barsAtCategories(rectangles, horizontalCategories, frame, true);
    const isV = y !== null && barsAtCategories(rectangles, verticalCategories, frame, false);
    if (isH === isV) return refuse('stacked-or-multiple-series');
    kind = isH ? 'hbar' : 'vbar';
    baseline = isH ? x : y;
  } else {
    if (largeOther.length !== 1) return refuse(largeOther.length ? 'stacked-or-multiple-series' : 'unsupported-mark-layout');
    const line = largeOther[0];
    if (line.x1 - line.x0 < (plot.x1 - plot.x0) * 0.35) return refuse('unsupported-mark-layout');
    if ((plot.x0 === 0 && line.x0 <= 1) || (plot.x1 === raster.width - 1 && line.x1 >= raster.width - 2) ||
        (plot.y0 === 0 && line.y0 <= 1) || (plot.y1 === raster.height - 1 && line.y1 >= raster.height - 2)) {
      return refuse('clipped-mark');
    }
    kind = 'line';
  }
  const isH = kind === 'hbar';
  const side = isH ? 'bottom' : 'left';
  const span = isH ? plot.x1 - plot.x0 : plot.y1 - plot.y0;
  const value = fit(positionedLabels(raster, frame, words, side), span, frame.ticks[side].length >= 3);
  if ('status' in value) return value;
  const categories = isH ? horizontalCategories : verticalCategories;
  if (!categories.some(c => c.label !== null)) return refuse('no-category-ticks');
  return { status: 'ok', plot, kind, value, categories, baseline, unevenCategories: unevenCategories(categories) };
}
