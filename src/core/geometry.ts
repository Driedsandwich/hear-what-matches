import { backgroundColor, colorAt, distance, median } from './raster.js';
import type { Box, Raster } from './types.js';
import type { Component } from './ink.js';

type Color = ReturnType<typeof colorAt>;

export interface Guide {
  pixel: number;
  start: number;
  end: number;
  from: number;
  to: number;
  color: Color;
}

export interface Geometry {
  components: Component[];
  xGuides: Guide[];
  yGuides: Guide[];
}

function sameShade(rgb: Uint8Array, at: number, r: number, g: number, b: number): boolean {
  return Math.abs(rgb[at] - r) <= 12 && Math.abs(rgb[at + 1] - g) <= 12 && Math.abs(rgb[at + 2] - b) <= 12;
}

function guides(width: number, height: number, rgb: Uint8Array, background: Color, alongX: boolean): Guide[] {
  const length = alongX ? width : height;
  const count = alongX ? height : width;
  const probe = Math.max(3, Math.round(count * 0.006));
  const stride = alongX ? 3 : width * 3;
  const across = alongX ? width * 3 : 3;
  const offset = across * probe;
  const lines: Guide[] = [];
  for (let cross = 0; cross < count; cross++) {
    const bins = new Map<number, {
      start: number; end: number; hits: number; isolated: number; isolatedStart: number; isolatedEnd: number; color: Color;
    }>();
    for (let i = 0, p = cross * across; i < length; i++, p += stride) {
      const r = rgb[p];
      const g = rgb[p + 1];
      const b = rgb[p + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 32 ||
          Math.max(Math.abs(r - background[0]), Math.abs(g - background[1]), Math.abs(b - background[2])) < 7) continue;
      const key = Math.round(r / 8) * 1089 + Math.round(g / 8) * 33 + Math.round(b / 8);
      // A guide is a long, thin stroke. Pixels in a filled bar aren't evidence
      // for a guide even if many bars happen to share the same color.
      const isolated = Number(!(cross >= probe && sameShade(rgb, p - offset, r, g, b)) &&
        !(cross + probe < count && sameShade(rgb, p + offset, r, g, b)));
      const bin = bins.get(key);
      if (bin) {
        bin.end = i;
        bin.hits++;
        bin.isolated += isolated;
        if (isolated) {
          bin.isolatedStart = Math.min(bin.isolatedStart, i);
          bin.isolatedEnd = i;
        }
      } else bins.set(key, {
        start: i, end: i, hits: 1, isolated, isolatedStart: isolated ? i : Infinity,
        isolatedEnd: isolated ? i : -Infinity, color: [r, g, b],
      });
    }
    const wins = [...bins.values()].filter(b => b.end - b.start >= length * 0.46 &&
        (b.hits >= length * 0.31 || b.isolated >= length * 0.24) &&
        b.isolated >= length * 0.065 && b.isolatedEnd - b.isolatedStart >= length * 0.43)
      .sort((a, b) => b.isolated - a.isolated || b.hits - a.hits);
    if (!wins.length) continue;
    const { start, end, color } = wins[0];
    lines.push({ pixel: cross, from: cross, to: cross, start, end, color });
  }
  const merged: Guide[] = [];
  for (const line of lines) {
    const prev = merged.at(-1);
    if (prev && line.from === prev.to + 1 && distance(line.color, prev.color) <= 28 &&
        Math.abs(line.start - prev.start) < length * 0.08 && Math.abs(line.end - prev.end) < length * 0.08) {
      if (distance(line.color, background) > distance(prev.color, background)) prev.color = line.color;
      prev.to = line.to;
      prev.pixel = (prev.from + prev.to) / 2;
      prev.start = Math.min(prev.start, line.start);
      prev.end = Math.max(prev.end, line.end);
    } else merged.push(line);
  }
  return merged.filter(g => g.to - g.from + 1 <= Math.max(3, count * 0.009));
}

export function geometry(raster: Raster, words: Box[]): Geometry {
  const { width, height, data } = raster;
  const background = backgroundColor(raster);
  const rgb = new Uint8Array(width * height * 3);
  const mask = new Uint8Array(width * height);
  for (let p = 0, i = 0, j = 0; p < mask.length; p++, i += 4, j += 3) {
    const alpha = data[i + 3] / 255;
    const r = 255 + alpha * (data[i] - 255);
    const g = 255 + alpha * (data[i + 1] - 255);
    const b = 255 + alpha * (data[i + 2] - 255);
    rgb[j] = r;
    rgb[j + 1] = g;
    rgb[j + 2] = b;
    const delta = Math.max(Math.abs(r - background[0]), Math.abs(g - background[1]), Math.abs(b - background[2]));
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (delta >= 23 && spread >= 27) mask[p] = 2;
    else if (delta >= 43) mask[p] = 1;
  }
  const yGuides = guides(width, height, rgb, background, true);
  const xGuides = guides(width, height, rgb, background, false);
  for (const [axis, found] of [[true, yGuides], [false, xGuides]] as const) {
    for (const [index, guide] of found.entries()) {
      const adjacent = [found[index - 1], found[index + 1]].filter(g => g &&
        Math.max(g.from, guide.from) - Math.min(g.to, guide.to) === 1 &&
        Math.min(g.end, guide.end) - Math.max(g.start, guide.start) >= (guide.end - guide.start) * 0.75);
      for (let cross = guide.from; cross <= guide.to; cross++) {
        for (let n = guide.start; n <= guide.end; n++) {
          const p = axis ? cross * width + n : n * width + cross;
          if (mask[p] !== 1) continue;
          const i = p * 3;
          const sample: Color = [rgb[i], rgb[i + 1], rgb[i + 2]];
          if (distance(sample, guide.color) <= 22 ||
              adjacent.some(g => n >= g.start && n <= g.end && distance(sample, g.color) <= 22)) mask[p] = 0;
        }
      }
    }
  }
  for (const w of words) {
    for (let y = Math.max(0, Math.floor(w.y0) - 1); y < Math.min(height, Math.ceil(w.y1) + 1); y++) {
      for (let x = Math.max(0, Math.floor(w.x0) - 1); x < Math.min(width, Math.ceil(w.x1) + 1); x++) {
        const p = y * width + x;
        if (mask[p] === 1) mask[p] = 0;
      }
    }
  }

  const components: Component[] = [];
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const x = p % width;
    const y = Math.floor(p / width);
    const pixels = [p];
    const component = { x0: x, x1: x, y0: y, y1: y, pixels };
    const mode = mask[p];
    mask[p] = 0;
    for (const q of pixels) {
      const x = q % width;
      const y = Math.floor(q / width);
      component.x0 = Math.min(component.x0, x);
      component.x1 = Math.max(component.x1, x);
      component.y0 = Math.min(component.y0, y);
      component.y1 = Math.max(component.y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const next = q + dy * width + dx;
        if (x + dx < 0 || x + dx >= width || mask[next] !== mode) continue;
        if (Math.max(Math.abs(rgb[3 * q] - rgb[3 * next]),
          Math.abs(rgb[3 * q + 1] - rgb[3 * next + 1]), Math.abs(rgb[3 * q + 2] - rgb[3 * next + 2])) >
            (mode === 1 ? 115 : 65)) continue;
        mask[next] = 0;
        pixels.push(next);
      }
    }
    if (pixels.length >= 10) components.push(component);
  }
  return { components, xGuides, yGuides };
}

export function componentBounds(components: Component[]) {
  return {
    x0: Math.min(...components.map(c => c.x0)), x1: Math.max(...components.map(c => c.x1)),
    y0: Math.min(...components.map(c => c.y0)), y1: Math.max(...components.map(c => c.y1)),
  };
}

/** A hollow rectangular stroke has a long edge on each side, including at its ends. */
export function isBar(c: Component, raster: Raster): boolean {
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  if (w < Math.max(4, raster.width * 0.012) || h < Math.max(4, raster.height * 0.014)) return false;
  if (c.pixels.length >= w * h * 0.76) return true;
  const edges = [new Set<number>(), new Set<number>(), new Set<number>(), new Set<number>()];
  for (const p of c.pixels) {
    const x = p % raster.width;
    const y = Math.floor(p / raster.width);
    if (x <= c.x0 + 2) edges[0].add(y);
    if (x >= c.x1 - 2) edges[1].add(y);
    if (y <= c.y0 + 2) edges[2].add(x);
    if (y >= c.y1 - 2) edges[3].add(x);
  }
  return edges.every((edge, i) => edge.size >= (i < 2 ? h : w) * 0.78);
}

export function barOrigin(bars: Component[], horizontal: boolean): number | null {
  const ends = bars.map(c => horizontal ? [c.x0 - 0.5, c.x1 + 0.5] : [c.y0 - 0.5, c.y1 + 0.5]);
  const span = Math.max(...ends.flat()) - Math.min(...ends.flat());
  const slack = Math.max(1.5, span * 0.006);
  const best = ends[0].flatMap(p => {
    const hits = ends.map(e => Math.abs(e[0] - p) < Math.abs(e[1] - p) ? e[0] : e[1]);
    if (hits.some(q => Math.abs(q - p) > slack)) return [];
    return [median(hits)];
  });
  return best.length === 1 ? best[0] : null;
}
