import { MATCH_FRACTION } from './budget.js';
import { plotInk, rectangular, substantial } from './ink.js';
import type { Component, PlotInk } from './ink.js';
import { geometry } from './geometry.js';
import { barsIn } from './layout.js';
import { findFrame, median, validRaster } from './raster.js';
import type { Axes, Category, Mark, Raster } from './types.js';

function barEnd(component: Component, width: number, horizontal: boolean, baseline: number): number | null {
  const crossMin = horizontal ? component.y0 : component.x0;
  const crossMax = horizontal ? component.y1 : component.x1;
  const alongMin = horizontal ? component.x0 : component.y0;
  const alongMax = horizontal ? component.x1 : component.y1;
  const nearMin = Math.abs(alongMin - baseline) < Math.abs(alongMax - baseline);
  const middle = (crossMin + crossMax) / 2;
  const radius = Math.max(1, (crossMax - crossMin) * 0.23);
  const ends = new Map<number, number>();
  for (const p of component.pixels) {
    const x = p % width;
    const y = Math.floor(p / width);
    const cross = horizontal ? y : x;
    if (Math.abs(cross - middle) > radius) continue;
    const along = horizontal ? x : y;
    const previous = ends.get(cross) ?? along;
    ends.set(cross, nearMin ? Math.max(previous, along) : Math.min(previous, along));
  }
  return ends.size ? median([...ends.values()]) + (nearMin ? 0.5 : -0.5) : null;
}

function linePositions(line: Component, width: number, plotHeight: number): Map<number, number | null> {
  const columns = new Map<number, number[]>();
  for (const p of line.pixels) {
    const x = p % width;
    const y = Math.floor(p / width);
    const ys = columns.get(x) ?? [];
    ys.push(y);
    columns.set(x, ys);
  }
  const heights = new Map<number, number | null>();
  const gaps = new Map<number, [number, number]>();
  for (const [x, ys] of columns) {
    ys.sort((a, b) => a - b);
    const breaks = ys.flatMap((y, i) => i > 0 && y - ys[i - 1] > 2 ? [i] : []);
    if (breaks.length === 1) gaps.set(x, [ys[breaks[0] - 1] + 1, ys[breaks[0]] - 1]);
    heights.set(x, breaks.length ? null : (ys[0] + ys[ys.length - 1]) / 2);
  }
  // Use a hollow point's center only when its gap closes on both sides and
  // stays short and roughly circular. Separated traces remain ambiguous.
  const limit = Math.max(4, Math.round(plotHeight * 0.021));
  for (const x of [...gaps.keys()].sort((a, b) => a - b)) {
    if (gaps.has(x - 1)) continue;
    const opening: [number, number][] = [];
    let end = x;
    for (let gap = gaps.get(end); gap; gap = gaps.get(++end)) opening.push(gap);
    const left = heights.get(x - 1);
    const right = heights.get(end);
    if (typeof left !== 'number' || typeof right !== 'number' || opening.length > limit) continue;
    if (opening.length === 1) {
      const close = (left + right) / 2;
      const [lo, hi] = opening[0];
      if (Math.abs(left - right) <= 2 && hi - lo < limit && close >= lo - 1 && close <= hi + 1) {
        heights.set(x, close);
      }
      continue;
    }
    const top = Math.min(...opening.map(([lo]) => lo));
    const bottom = Math.max(...opening.map(([, hi]) => hi));
    const height = bottom - top + 1;
    if (height > limit ||
        height < opening.length * 0.6 || height > opening.length * 1.5 ||
        left < top - 1 || left > bottom + 1 || right < top - 1 || right > bottom + 1 ||
        !opening.every(([lo, hi], i) => i === 0 || lo <= opening[i - 1][1] && hi >= opening[i - 1][0])) continue;
    for (let column = x; column < end; column++) heights.set(column, (top + bottom) / 2);
  }
  return heights;
}

export function measureInk(axes: Axes, ink: PlotInk): Mark[] {
  const horizontal = axes.kind === 'hbar';
  const bar = axes.kind !== 'line';
  const span = horizontal ? axes.plot.y1 - axes.plot.y0 : axes.plot.x1 - axes.plot.x0;
  const relevant = axes.textMasks ? ink.components : bar ? ink.components.filter(c => rectangular(c, axes.plot)) :
    ink.components.filter(c => substantial(c, axes.plot));
  const heights = !bar && relevant.length === 1 ?
    linePositions(relevant[0], ink.width, axes.plot.y1 - axes.plot.y0) : null;
  const frame = ink.frame?.plot;
  const clippedColumns = new Set<number>();
  if (heights && frame) for (const p of relevant[0].pixels) {
    const y = Math.floor(p / ink.width);
    if (y === frame.y0 + 1 || y === frame.y1 - 1) clippedColumns.add(p % ink.width);
  }
  return axes.categories.map(category => {
    let p: number | null = null;
    let ambiguous = false;
    let locationError = 0.5;
    if (bar && axes.baseline !== null) {
      const candidates = relevant.filter(c => {
        const center = horizontal ? (c.y0 + c.y1) / 2 : (c.x0 + c.x1) / 2;
        return Math.abs(category.pixel - center) <= Math.max(1.6, span * 0.011);
      });
      if (candidates.length === 1) {
        const c = candidates[0];
        p = barEnd(c, ink.width, horizontal, axes.baseline);
        if (c.x0 === 0 || c.y0 === 0 || c.x1 === ink.width - 1 || c.y1 === ink.height - 1 ||
            (frame && ((frame.x0 === 0 && c.x0 === 1) || (frame.y0 === 0 && c.y0 === 1) ||
              (frame.x1 === ink.width - 1 && c.x1 === ink.width - 2) ||
              (frame.y1 === ink.height - 1 && c.y1 === ink.height - 2))) ||
            (frame && p !== null && (horizontal ? p <= frame.x0 + 0.5 || p >= frame.x1 - 0.5 :
              p <= frame.y0 + 0.5 || p >= frame.y1 - 0.5))) {
          return { category, point: null, value: null, reason: 'clipped-mark' };
        }
      }
      ambiguous = candidates.length > 1;
    } else if (heights) {
      const x = Math.max(axes.plot.x0, Math.min(axes.plot.x1, category.pixel));
      if (clippedColumns.has(Math.floor(x)) || clippedColumns.has(Math.ceil(x))) {
        return { category, point: null, value: null, reason: 'clipped-mark' };
      }
      const a = heights.get(Math.floor(x));
      const b = heights.get(Math.ceil(x));
      if (typeof a === 'number' && typeof b === 'number') {
        p = a + (b - a) * (x - Math.floor(x));
      } else if (typeof a === 'number' || typeof b === 'number') {
        if (a !== null && b !== null) p = a ?? b ?? null;
      }
      ambiguous = a === null || b === null;
      const before = heights.get(Math.floor(x) - 2);
      const after = heights.get(Math.ceil(x) + 2);
      if (typeof before === 'number' && typeof after === 'number') {
        const slope = Math.abs(after - before) / (Math.ceil(x) - Math.floor(x) + 4);
        locationError += slope * (category.uncertainty ?? 0);
      }
    }
    if (p === null) return noMark(category, ambiguous);
    const point = horizontal ? { x: p, y: category.pixel } : { x: category.pixel, y: p };
    const uncertainty = Math.hypot(axes.value.uncertainty ?? 0, locationError);
    const valueSpan = horizontal ? axes.plot.x1 - axes.plot.x0 : axes.plot.y1 - axes.plot.y0;
    if (uncertainty > MATCH_FRACTION * valueSpan) {
      return { category, point: null, value: null, reason: 'uncertain-mark', uncertainty };
    }
    return { category, point, value: axes.value.a * p + axes.value.b, uncertainty };
  });
}

function noMark(category: Category, ambiguous = false): Mark {
  return { category, point: null, value: null, reason: ambiguous ? 'ambiguous-mark' : 'mark-not-visible' };
}

export function measureMarks(raster: Raster, axes: Axes): Mark[] {
  if (!validRaster(raster)) return axes.categories.map(c => noMark(c));
  if (axes.textMasks) {
    const drawing = geometry(raster, axes.textMasks);
    const { plot } = axes;
    const components = axes.kind === 'line' ? drawing.components.filter(c =>
      c.x0 === plot.x0 && c.x1 === plot.x1 && c.y0 >= plot.y0 && c.y1 <= plot.y1)
      : barsIn(drawing, raster);
    return measureInk(axes, { width: raster.width, height: raster.height, components });
  }
  const frame = findFrame(raster);
  if (!frame || Object.keys(frame.plot).some(key => {
    const k = key as keyof Axes['plot'];
    return frame.plot[k] !== axes.plot[k];
  })) return axes.categories.map(c => noMark(c));
  return measureInk(axes, plotInk(raster, frame));
}
