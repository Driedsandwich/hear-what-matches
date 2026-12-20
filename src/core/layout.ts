import { findScale, outside, separateLeftTicks, unionWords, validWords, wordCenter } from './calibration.js';
import { barOrigin, componentBounds, geometry, isBar } from './geometry.js';
import type { Geometry, Guide } from './geometry.js';
import type { Component, PlotInk } from './ink.js';
import { backgroundColor, colorAt, luminance, median } from './raster.js';
import type { Frame } from './raster.js';
import type { Axes, Box, Category, Raster, Refusal, RefusalReason, Word } from './types.js';

type Analysis = { axes: Axes; ink: PlotInk } | Refusal;

export function unevenCategories(categories: Category[]): boolean {
  const gaps = categories.slice(1).map((c, i) => c.pixel - categories[i].pixel);
  const pitch = median(gaps);
  return gaps.some((gap, i) => Math.abs(gap - pitch) >
    Math.max(2, (categories[i].uncertainty ?? 0.5) + (categories[i + 1].uncertainty ?? 0.5)));
}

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
  const uneven = pitches.some(p => p <= pitch * 0.41 || p >= pitch * 1.7);
  const band = horizontal ? words.filter(w => w.text.trim() && outside(w, bounds, 'left')) : bottomBand(words, bounds);
  const maxGap = horizontal ? pitch * 0.61 : Infinity;
  if (!band.length) return null;
  const slots = centers.map(pixel => ({ pixel, words: [] as Word[] }));
  // A label centred on another band is evidence of a bar missing from the mask.
  if (!uneven && band.some(w => {
    const p = wordCenter(w, !horizontal);
    return [centers[0] - pitch, centers.at(-1)! + pitch].some(edge => Math.abs(edge - p) < pitch * 0.17) &&
      (horizontal ? centers.some(center => band.some(v => Math.abs(wordCenter(v, false) - center) < pitch * 0.19 &&
        Math.abs(v.x1 - w.x1) < Math.max(4, (w.y1 - w.y0) * 0.58))) : w.x1 - w.x0 < pitch * 0.8);
  })) return null;
  for (const w of band) {
    const p = wordCenter(w, !horizontal);
    const slot = slots.reduce((best, candidate) => Math.abs(candidate.pixel - p) < Math.abs(best.pixel - p) ? candidate : best);
    const index = slots.indexOf(slot);
    const space = Math.min(pitches[index - 1] ?? Infinity, pitches[index] ?? Infinity);
    if (Math.abs(slot.pixel - p) <= Math.min(space * 0.46, pitch * (horizontal ? 0.27 : 0.48))) slot.words.push(w);
  }
  const labelled = slots.filter(s => s.words.length).length;
  if (labelled < (uneven ? slots.length : Math.max(2, Math.ceil(slots.length * 0.65)))) return null;
  return slots.map(({ pixel, words }) => {
    if (!words.length) return { pixel, label: null };
    const parts = words.sort((a, b) => a.x0 - b.x0);
    const split = parts.findIndex((w, i) => i > 0 && w.x0 - parts[i - 1].x1 > Math.min(maxGap, (w.y1 - w.y0) * 1.15));
    const box = unionWords(split < 0 ? parts : parts.slice(0, split));
    return Math.abs(wordCenter(box, !horizontal) - pixel) <= pitch * 0.28 ?
      { pixel, label: box.text } : { pixel, label: null };
  });
}

function lineCategories(raster: Raster, words: Word[], bounds: Box, guides: Guide[], axis: number): Category[] | null {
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
  if (!samples.length) {
    // Verify the position of each category from its own tick. Uneven categories
    // cannot be recovered by interpolating positions for missing labels.
    if (labels.length < 3 || !unevenCategories(positions.map(pixel => ({ pixel, label: null })))) return null;
    const background = luminance(backgroundColor(raster));
    const registered = labels.map((label, i) => {
      const p = positions[i];
      const near = Math.min(4, (label.x1 - label.x0) * 0.24);
      const hits: number[] = [];
      for (let x = Math.ceil(p - near); x <= Math.floor(p + near); x++) {
        let depth = 0;
        for (let y = Math.round(axis) + 1; y < Math.min(label.y0, axis + 8); y++) {
          if (Math.abs(luminance(colorAt(raster, x, y)) - background) < 48) break;
          depth++;
        }
        if (depth >= 2) hits.push(x);
      }
      return hits.length && hits.at(-1)! - hits[0] <= 3 ?
        { pixel: median(hits), label: label.text, uncertainty: 0.5 } : null;
    });
    return registered.every(c => c !== null) ? registered : null;
  }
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

function barEdgeInk(component: Component, bars: Component[], raster: Raster, horizontal: boolean, origin: number): boolean {
  const atOrigin = Math.max(4, (horizontal ? raster.width : raster.height) * 0.012);
  return component.pixels.every(p => {
    const x = p % raster.width;
    const y = Math.floor(p / raster.width);
    if (Math.abs((horizontal ? x : y) - origin) <= atOrigin) return true;
    return bars.some(b => x >= b.x0 - 2 && x <= b.x1 + 2 && y >= b.y0 - 2 && y <= b.y1 + 2 &&
      Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y) <= 2);
  });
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
  if (bars.length >= 2) {
    const bounds = componentBounds(bars);
    const orientations = [true, false].filter(horizontal => barOrigin(bars, horizontal) !== null);
    if (!orientations.length) return refused('stacked-or-multiple-series');
    const layouts = orientations.map((horizontal): {
      scale: ReturnType<typeof findScale> | 'stacked-or-multiple-series'; categories: Category[] | null; axes: Axes | null;
    } => {
      const cleaned = separateLeftTicks(raster, words, bounds, drawing);
      const scale = findScale(raster, cleaned, bounds, horizontal, guides(horizontal));
      const origin = barOrigin(bars, horizontal)!;
      const longOther = other.some(c => (c.x1 - c.x0 >= raster.width * 0.18 || c.y1 - c.y0 >= raster.height * 0.22) &&
        !barEdgeInk(c, bars, raster, horizontal, origin));
      const touching = drawing.components.some(c => !bars.includes(c) &&
        bars.some(bar => touchesBarEnd(c, bar, horizontal)) && !barEdgeInk(c, bars, raster, horizontal, origin));
      if (longOther || touching) return { scale: 'stacked-or-multiple-series', categories: null, axes: null };
      const categories = barCategories(bars, horizontal, cleaned, bounds);
      if (typeof scale === 'string' || !categories) return { scale, categories, axes: null };
      const [min, max] = scale.range;
      const plot = horizontal ? { ...bounds, x0: min, x1: max } : { ...bounds, y0: min, y1: max };
      const axes: Axes = {
        status: 'ok', kind: horizontal ? 'hbar' : 'vbar', plot, value: scale.value,
        categories, baseline: origin, textMasks, unevenCategories: unevenCategories(categories),
      };
      return { scale, categories, axes };
    });
    const valid = layouts.flatMap(l => l.axes ? [l.axes] : []);
    if (valid.length === 1) return { axes: valid[0], ink: { width: raster.width, height: raster.height, components: bars } };
    if (valid.length > 1) return refused('unsupported-mark-layout');
    const diagnostics = layouts.find(l => l.categories) ?? layouts[0];
    return refused(typeof diagnostics.scale === 'string' ? diagnostics.scale : 'category-count-mismatch');
  }
  const traces = other.filter(c => c.x1 - c.x0 >= raster.width * 0.34);
  if (traces.length !== 1 || bars.length) {
    return refused(traces.length > 1 || bars.length ? 'stacked-or-multiple-series' : 'unsupported-mark-layout');
  }
  const line = traces[0];
  if (line.x0 === 0 || line.x1 === raster.width - 1 || line.y0 === 0 || line.y1 === raster.height - 1) {
    return refused('clipped-mark');
  }
  const bounds = componentBounds([line]);
  const density = line.pixels.length / ((line.x1 - line.x0 + 1) * (line.y1 - line.y0 + 1));
  if (density >= 0.38 && line.y1 - line.y0 > 8) return refused('unsupported-mark-layout');
  if (other.some(c => c !== line && c.x0 < line.x1 && c.x1 > line.x0 &&
      c.y0 <= line.y1 + 3 && c.y1 >= line.y0 - 3)) return refused('stacked-or-multiple-series');
  const scale = findScale(raster, separateLeftTicks(raster, words, bounds, drawing), bounds, false, guides(false));
  if (typeof scale === 'string') return refused(scale);
  const [y0, y1] = scale.range;
  const categories = lineCategories(raster, words, bounds, drawing.xGuides, y1);
  if (!categories) return refused('no-category-ticks');
  return {
    axes: {
      status: 'ok', kind: 'line', plot: { ...bounds, y0, y1 }, value: scale.value,
      categories, baseline: null, textMasks, unevenCategories: unevenCategories(categories),
    },
    ink: { width: raster.width, height: raster.height, components: [line] },
  };
}
