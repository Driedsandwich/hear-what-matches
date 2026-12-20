import type { Box, Raster } from './types.js';

export type Side = 'left' | 'right' | 'top' | 'bottom';
type Color = [number, number, number];

export interface Frame {
  plot: Box;
  background: Color;
  light: boolean;
  ticks: Record<Side, number[]>;
  spines: Record<Side, boolean>;
}

export function validRaster({ width, height, data }: Raster): boolean {
  return Number.isSafeInteger(width) && width >= 24 &&
    Number.isSafeInteger(height) && height >= 24 && data.length === width * height * 4;
}

export function colorAt({ width, data }: Raster, x: number, y: number): Color {
  const i = (y * width + x) * 4;
  const a = data[i + 3] / 255;
  return [
    255 + a * (data[i] - 255),
    255 + a * (data[i + 1] - 255),
    255 + a * (data[i + 2] - 255),
  ];
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
}

export function luminance([r, g, b]: Color): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function luminanceAt(data: Uint8ClampedArray, offset: number): number {
  const alpha = data[offset + 3] / 255;
  return 0.299 * (255 + alpha * (data[offset] - 255)) +
    0.587 * (255 + alpha * (data[offset + 1] - 255)) +
    0.114 * (255 + alpha * (data[offset + 2] - 255));
}

export function distance(a: Color, b: Color): number {
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
}

interface Run {
  cross: number;
  start: number;
  end: number;
  strength: number;
}

function runs(width: number, height: number, ink: Uint8Array, horizontal: boolean): Run[] {
  const length = horizontal ? width : height;
  const count = horizontal ? height : width;
  const minLength = Math.round(length * 0.36);
  const maxGap = Math.max(1, Math.round(length * 0.005));
  const found: Run[] = [];
  for (let cross = 0; cross < count; cross++) {
    let start = 0;
    let end = -Infinity;
    let strength = 0;
    for (let along = 0; along < length; along++) {
      const p = horizontal ? cross * width + along : along * width + cross;
      if (ink[p] < 80) continue;
      if (along - end > maxGap + 1) {
        if (end - start >= minLength) found.push({ cross, start, end, strength: strength / (end - start + 1) });
        start = along;
        strength = 0;
      }
      end = along;
      strength += ink[p];
    }
    if (end - start >= minLength) found.push({ cross, start, end, strength: strength / (end - start + 1) });
  }
  return found;
}

export function backgroundColor(raster: Raster): Color {
  const { width, height } = raster;
  const corners = [colorAt(raster, 0, 0), colorAt(raster, width - 1, 0),
    colorAt(raster, 0, height - 1), colorAt(raster, width - 1, height - 1)];
  return [
    median(corners.map(c => c[0])), median(corners.map(c => c[1])), median(corners.map(c => c[2])),
  ];
}

export function findFrame(raster: Raster): Frame | null {
  if (!validRaster(raster)) return null;
  const { width, height, data } = raster;
  const background = backgroundColor(raster);
  const bg = luminance(background);
  const light = bg >= 128;
  const ink = new Uint8Array(width * height);
  for (let p = 0; p < ink.length; p++) {
    const delta = luminanceAt(data, p * 4) - bg;
    ink[p] = Math.max(0, light ? -delta : delta);
  }
  const hs = runs(width, height, ink, true);
  const vs = runs(width, height, ink, false);
  const near = Math.max(5, Math.round(Math.min(width, height) * 0.012));
  let left: Run | undefined;
  let bottom: Run | undefined;
  let best = 0;
  for (const h of hs) for (const v of vs) {
    if (Math.abs(h.start - v.cross) > near || Math.abs(v.end - h.cross) > near) continue;
    const area = (h.end - v.cross) * (h.cross - v.start);
    const score = area * (h.strength + v.strength);
    if (score > best) {
      best = score;
      left = v;
      bottom = h;
    }
  }
  if (!left || !bottom) return null;
  const l = left;
  const b = bottom;
  const right = vs.filter(v => Math.abs(v.cross - b.end) <= near &&
      Math.abs(v.start - l.start) <= near && Math.abs(v.end - b.cross) <= near)
    .sort((a, c) => c.strength - a.strength)[0];
  const top = hs.filter(h => Math.abs(h.cross - l.start) <= near &&
      Math.abs(h.start - l.cross) <= near && Math.abs(h.end - b.end) <= near)
    .sort((a, c) => c.strength - a.strength)[0];
  const plot: Box = { x0: l.cross, x1: right?.cross ?? b.end, y0: top?.cross ?? l.start, y1: b.cross };
  const spines = { bottom: true, left: true, right: !!right, top: !!top };
  const ticks = { bottom: [] as number[], left: [] as number[], right: [] as number[], top: [] as number[] };
  for (const side of ['left', 'bottom', 'right', 'top'] as const) {
    if (!spines[side]) continue;
    const alongX = side === 'bottom' || side === 'top';
    const outward = side === 'bottom' || side === 'right' ? 1 : -1;
    const cross = side === 'left' ? plot.x0 : side === 'right' ? plot.x1 :
      side === 'top' ? plot.y0 : plot.y1;
    const begin = alongX ? plot.x0 : plot.y0;
    const end = alongX ? plot.x1 : plot.y1;
    const thickness = Math.max(2, Math.round(Math.min(width, height) * 0.004));
    let group: number[] = [];
    for (let p = begin; p <= end + 1; p++) {
      let hits = 0;
      for (let step = 1; step <= thickness + 1 && p <= end; step++) {
        const q = cross + outward * step;
        const x = alongX ? p : q;
        const y = alongX ? q : p;
        if (x < 0 || x >= width || y < 0 || y >= height || ink[y * width + x] < 80) break;
        hits++;
      }
      if (hits >= thickness) {
        group.push(p);
      } else if (group.length) {
        if (group.length <= 2 * thickness + 1) ticks[side].push(median(group));
        group = [];
      }
    }
  }
  return { plot, background, light, spines, ticks };
}
