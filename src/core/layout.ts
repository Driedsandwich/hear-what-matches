import { findScale, outside, unionWords, validWords, wordCenter } from './calibration.js';
import { barOrigin, componentBounds, geometry, isBar } from './geometry.js';
import type { Geometry, Guide } from './geometry.js';
import type { Component, PlotInk } from './ink.js';
import { median } from './raster.js';
import type { Frame } from './raster.js';
import type { Axes, Box, Category, Raster, Refusal, RefusalReason, Word } from './types.js';

type Analysis = { axes: Axes; ink: PlotInk } | Refusal;

function refused(reason: RefusalReason): Refusal {
  return { status: 'refused', reason };
}

function bottomBand(words: Word[], bounds: Box): Word[] {
  const possible = words.filter(w => w.text.trim() && outside(w, bounds, 'bottom') &&
    wordCenter(w, true) >= bounds.x0 - (w.x1 - w.x0) && wordCenter(w, true) <= bounds.x1 + (w.x1 - w.x0));
  const bands = possible.map(w => {
    const height = w.y1 - w.y0;
    return possible.filter(v => Math.abs(wordCenter(w, false) - wordCenter(v, false)) <=
      Math.max(height, v.y1 - v.y0) * 0.46);
  });
  return bands.filter(band => band.length >= 2).sort((a, b) => a[0].y0 - b[0].y0)[0] ?? [];
}

function barCategories(bars: Component[], horizontal: boolean, words: Word[], bounds: Box): Category[] | null {
  const centers = bars.map(b => wordCenter(b, !horizontal)).sort((a, b) => a - b);
  const pitches = centers.slice(1).map((p, i) => p - centers[i]);
  const pitch = median(pitches);
  if (pitches.some(p => p <= pitch * 0.41 || p >= pitch * 1.7)) return null;
  const band = horizontal ? words.filter(w => w.text.trim() && outside(w, bounds, 'left')) : bottomBand(words, bounds);
  const maxGap = horizontal ? pitch * 0.61 : Infinity;
  if (!band.length) return null;
  const slots = centers.map(pixel => ({ pixel, words: [] as Word[] }));
  // A label centred on another band is evidence of a bar missing from the mask.
  if (band.some(w => {
    const p = wordCenter(w, !horizontal);
    return [centers[0] - pitch, centers.at(-1)! + pitch].some(edge => Math.abs(edge - p) < pitch * 0.17) &&
      (horizontal ? centers.some(center => band.some(v => Math.abs(wordCenter(v, false) - center) < pitch * 0.19 &&
        Math.abs(v.x1 - w.x1) < Math.max(4, (w.y1 - w.y0) * 0.58))) : w.x1 - w.x0 < pitch * 0.8);
  })) return null;
  for (const w of band) {
    const p = wordCenter(w, !horizontal);
    const slot = slots.reduce((best, candidate) => Math.abs(candidate.pixel - p) < Math.abs(best.pixel - p) ? candidate : best);
    if (Math.abs(slot.pixel - p) <= pitch * (horizontal ? 0.27 : 0.48)) slot.words.push(w);
  }
  if (slots.filter(s => s.words.length).length < Math.max(2, Math.ceil(slots.length * 0.65))) return null;
  return slots.map(({ pixel, words }) => {
    if (!words.length) return { pixel, label: null };
    const parts = words.sort((a, b) => a.x0 - b.x0);
    const split = parts.findIndex((w, i) => i > 0 && w.x0 - parts[i - 1].x1 > Math.min(maxGap, (w.y1 - w.y0) * 1.15));
    const box = unionWords(split < 0 ? parts : parts.slice(0, split));
    return Math.abs(wordCenter(box, !horizontal) - pixel) <= pitch * 0.28 ?
      { pixel, label: box.text } : { pixel, label: null };
  });
}

function lineCategories(words: Word[], bounds: Box, guides: Guide[]): Category[] | null {
  const band = bottomBand(words, bounds).sort((a, b) => a.x0 - b.x0);
  const grouped: Word[][] = [];
  for (const word of band) {
    const prev = grouped.at(-1);
    if (prev && word.x0 - prev.at(-1)!.x1 < (word.y1 - word.y0) * 0.9) prev.push(word);
    else grouped.push([word]);
  }
  const labels = grouped.map(group => unionWords(group));
  const positions = labels.map(word => wordCenter(word, true));
  if (positions.length < 2) return null;
  const span = bounds.x1 - bounds.x0;
  const edge = Math.max(5, span * 0.025);
  const near = positions.filter(p => p >= bounds.x0 - edge && p <= bounds.x1 + edge);
  if (near.length !== positions.length) return null;
  let samples: number[] = [];
  let error = Infinity;
  for (let count = Math.max(2, near.length); count <= Math.min(35, Math.floor(near.length * 1.65)); count++) {
    const pitch = span / (count - 1);
    const indices = near.map(p => Math.round((p - bounds.x0) / pitch));
    if (indices.some(i => i < 0 || i >= count) || new Set(indices).size !== near.length) continue;
    const offsets = near.map((p, i) => p - indices[i] * pitch);
    const center = median(offsets);
    const deviations = offsets.map(p => Math.abs(p - center));
    const score = median(deviations) + Math.max(...deviations) * 0.4 + (count - near.length) * 0.55;
    if (Math.max(...deviations) > Math.min(edge, pitch * 0.19) || score >= error) continue;
    const mx = indices.reduce((s, n) => s + n, 0) / indices.length;
    const my = near.reduce((s, n) => s + n, 0) / near.length;
    const fittedPitch = near.reduce((s, p, i) => s + (p - my) * (indices[i] - mx), 0) /
      indices.reduce((s, n) => s + (n - mx) ** 2, 0);
    const start = my - fittedPitch * mx;
    if (Math.abs(start - bounds.x0) > edge || Math.abs(start + fittedPitch * (count - 1) - bounds.x1) > edge) continue;
    samples = Array.from({ length: count }, (_, i) => start + fittedPitch * i);
    error = score;
  }
  if (!samples.length) return null;
  const pitch = (samples.at(-1)! - samples[0]) / (samples.length - 1);
  return samples.map(sample => {
    const i = positions.findIndex(p => Math.abs(p - sample) <= pitch * 0.19);
    const actual = positions[i];
    const close = guides.filter(g => Math.abs(g.pixel - sample) <= Math.min(4, pitch * 0.11));
    const position = close.length === 1 ? close[0].pixel : sample;
    return {
      pixel: position, label: i < 0 ? null : labels[i].text,
      uncertainty: close.length === 1 ? 0.5 : Math.max(0.7, i < 0 ? 0 : Math.abs(position - actual) * 0.5),
    };
  });
}

function significant(c: Component, raster: Raster): boolean {
  return c.x1 - c.x0 >= 3 && c.y1 - c.y0 >= 3 &&
    c.pixels.length >= Math.max(18, raster.width * raster.height * 0.00014) &&
    (c.x1 - c.x0 >= raster.width * 0.043 || c.y1 - c.y0 >= raster.height * 0.048);
}

function withinFringe(c: Component, bar: Component): boolean {
  return c.x0 >= bar.x0 - 2 && c.x1 <= bar.x1 + 2 && c.y0 >= bar.y0 - 2 && c.y1 <= bar.y1 + 2 &&
    (c.x0 <= bar.x0 + 2 || c.x1 >= bar.x1 - 2 || c.y0 <= bar.y0 + 2 || c.y1 >= bar.y1 - 2) &&
    c.pixels.length < bar.pixels.length * 0.32;
}

function touchesBarEnd(component: Component, bar: Component, horizontal: boolean): boolean {
  const across = horizontal ? ['y0', 'y1'] as const : ['x0', 'x1'] as const;
  const along = horizontal ? ['x0', 'x1'] as const : ['y0', 'y1'] as const;
  const barWidth = bar[across[1]] - bar[across[0]] + 1;
  const overlap = Math.min(component[across[1]], bar[across[1]]) -
    Math.max(component[across[0]], bar[across[0]]) + 1;
  if (overlap < barWidth * 0.55 || component.pixels.length < overlap * 1.7) return false;
  const [start, end] = along;
  return (component[end] >= bar[start] - 2 && component[end] <= bar[start] + 2 &&
    component[start] < bar[start] - 2) ||
    (component[start] >= bar[end] - 2 && component[start] <= bar[end] + 2 &&
    component[end] > bar[end] + 2);
}

export function barsIn(drawing: Geometry, raster: Raster): Component[] {
  const candidates = drawing.components.filter(c => significant(c, raster) && isBar(c, raster));
  return candidates.filter(c => !candidates.some(other => c !== other && withinFringe(c, other)));
}

export function inferLayout(raster: Raster, input: Word[], frame: Frame | null): Analysis {
  const words = validWords(raster, input);
  const textMasks = words.map(({ x0, x1, y0, y1 }) => ({ x0, x1, y0, y1 }));
  const drawing = geometry(raster, textMasks);
  function guides(horizontal: boolean) {
    const detected = horizontal ? drawing.xGuides : drawing.yGuides;
    const ticks = frame?.ticks[horizontal ? 'bottom' : 'left'] ?? [];
    if (ticks.length < 3) return detected;
    return [...ticks.map(pixel => ({ pixel, registered: true })),
      ...detected.filter(g => !ticks.some(t => Math.abs(t - g.pixel) <= 2.5))];
  }
  const bars = barsIn(drawing, raster);
  const other = drawing.components.filter(c => significant(c, raster) &&
    !bars.includes(c) && !bars.some(b => withinFringe(c, b)) &&
    !drawing.xGuides.some(g => c.x1 - c.x0 < raster.width * 0.026 && c.x0 <= g.pixel + 2 && c.x1 >= g.pixel - 2 &&
      (c.x1 - c.x0) / (c.y1 - c.y0) < 0.08));
  if (bars.length && other.some(c => c.x1 - c.x0 >= raster.width * 0.18 || c.y1 - c.y0 >= raster.height * 0.22)) {
    return refused('stacked-or-multiple-series');
  }
  if (bars.length >= 2) {
    const bounds = componentBounds(bars);
    const orientations = [true, false].filter(horizontal => barOrigin(bars, horizontal) !== null);
    if (!orientations.length) return refused('stacked-or-multiple-series');
    const layouts = orientations.map((horizontal): {
      scale: ReturnType<typeof findScale> | 'stacked-or-multiple-series'; categories: Category[] | null; axes: Axes | null;
    } => {
      const scale = findScale(raster, words, bounds, horizontal, guides(horizontal));
      const touching = drawing.components.some(c => !bars.includes(c) &&
        bars.some(bar => touchesBarEnd(c, bar, horizontal)));
      if (touching) return { scale: 'stacked-or-multiple-series', categories: null, axes: null };
      const categories = barCategories(bars, horizontal, words, bounds);
      if (typeof scale === 'string' || !categories) return { scale, categories, axes: null };
      const [min, max] = scale.range;
      const plot = horizontal ? { ...bounds, x0: min, x1: max } : { ...bounds, y0: min, y1: max };
      const axes: Axes = {
        status: 'ok', kind: horizontal ? 'hbar' : 'vbar', plot, value: scale.value,
        categories, baseline: barOrigin(bars, horizontal), textMasks,
      };
      return { scale, categories, axes };
    });
    const valid = layouts.flatMap(l => l.axes ? [l.axes] : []);
    if (valid.length === 1) return { axes: valid[0], ink: { width: raster.width, components: bars } };
    if (valid.length > 1) return refused('unsupported-mark-layout');
    const diagnostics = layouts.find(l => l.categories) ?? layouts[0];
    return refused(typeof diagnostics.scale === 'string' ? diagnostics.scale : 'category-count-mismatch');
  }
  const traces = other.filter(c => c.x1 - c.x0 >= raster.width * 0.34);
  if (traces.length !== 1 || bars.length) {
    return refused(traces.length > 1 || bars.length ? 'stacked-or-multiple-series' : 'unsupported-mark-layout');
  }
  const line = traces[0];
  const bounds = componentBounds([line]);
  const density = line.pixels.length / ((line.x1 - line.x0 + 1) * (line.y1 - line.y0 + 1));
  if (density >= 0.38 && line.y1 - line.y0 > 8) return refused('unsupported-mark-layout');
  if (other.some(c => c !== line && c.x0 < line.x1 && c.x1 > line.x0 &&
      c.y0 <= line.y1 + 3 && c.y1 >= line.y0 - 3)) return refused('stacked-or-multiple-series');
  const scale = findScale(raster, words, bounds, false, guides(false));
  if (typeof scale === 'string') return refused(scale);
  const categories = lineCategories(words, bounds, drawing.xGuides);
  if (!categories) return refused('no-category-ticks');
  const [y0, y1] = scale.range;
  return {
    axes: { status: 'ok', kind: 'line', plot: { ...bounds, y0, y1 }, value: scale.value, categories, baseline: null, textMasks },
    ink: { width: raster.width, components: [line] },
  };
}
