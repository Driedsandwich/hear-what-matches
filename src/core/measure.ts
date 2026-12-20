import { plotInk, rectangular, substantial } from './ink.js';
import type { Component, PlotInk } from './ink.js';
import { findFrame, median } from './raster.js';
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
  const limit = Math.max(4, Math.round(plotHeight * 0.012));
  for (const x of [...gaps.keys()].sort((a, b) => a - b)) {
    if (gaps.has(x - 1)) continue;
    const opening: [number, number][] = [];
    let end = x;
    for (let gap = gaps.get(end); gap; gap = gaps.get(++end)) opening.push(gap);
    const left = heights.get(x - 1);
    const right = heights.get(end);
    if (typeof left !== 'number' || typeof right !== 'number' ||
        opening.length < 2 || opening.length > limit) continue;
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
  const relevant = bar ? ink.components.filter(c => rectangular(c, axes.plot)) :
    ink.components.filter(c => substantial(c, axes.plot));
  const heights = !bar && relevant.length === 1 ?
    linePositions(relevant[0], ink.width, axes.plot.y1 - axes.plot.y0) : null;
  return axes.categories.map(category => {
    let p: number | null = null;
    let ambiguous = false;
    if (bar && axes.baseline !== null) {
      const candidates = relevant.filter(c => {
        const center = horizontal ? (c.y0 + c.y1) / 2 : (c.x0 + c.x1) / 2;
        return Math.abs(category.pixel - center) <= Math.max(1.6, span * 0.011);
      });
      if (candidates.length === 1) p = barEnd(candidates[0], ink.width, horizontal, axes.baseline);
      ambiguous = candidates.length > 1;
    } else if (heights) {
      const x = category.pixel;
      const a = heights.get(Math.floor(x));
      const b = heights.get(Math.ceil(x));
      if (typeof a === 'number' && typeof b === 'number') {
        p = a + (b - a) * (x - Math.floor(x));
      } else if (typeof a === 'number' || typeof b === 'number') {
        if (a !== null && b !== null) p = a ?? b ?? null;
      }
      ambiguous = a === null || b === null;
    }
    if (p === null) return noMark(category, ambiguous);
    const point = horizontal ? { x: p, y: category.pixel } : { x: category.pixel, y: p };
    return { category, point, value: axes.value.a * p + axes.value.b };
  });
}

function noMark(category: Category, ambiguous = false): Mark {
  return { category, point: null, value: null, reason: ambiguous ? 'ambiguous-mark' : 'mark-not-visible' };
}

export function measureMarks(raster: Raster, axes: Axes): Mark[] {
  const frame = findFrame(raster);
  if (!frame || Object.keys(frame.plot).some(key => {
    const k = key as keyof Axes['plot'];
    return frame.plot[k] !== axes.plot[k];
  })) return axes.categories.map(c => noMark(c));
  return measureInk(axes, plotInk(raster, frame));
}
