import { colorAt, distance, luminance } from './raster.js';
import type { Frame } from './raster.js';
import type { Box, Raster } from './types.js';

export interface Component extends Box {
  pixels: number[];
}

export interface PlotInk {
  components: Component[];
  width: number;
  height: number;
  frame?: Frame;
}

export function plotInk(raster: Raster, frame: Frame): PlotInk {
  const { plot, background, light } = frame;
  const { width, height } = raster;
  const mask = new Uint8Array(width * height);
  const rgb = new Uint8Array(mask.length * 3);
  const bg = luminance(background);
  const inner = { x0: plot.x0 + 1, y0: plot.y0 + 1, x1: plot.x1 - 1, y1: plot.y1 - 1 };
  const rows = new Uint32Array(height);
  const cols = new Uint32Array(width);
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const c = colorAt(raster, x, y);
    const p = y * width + x;
    const chroma = Math.max(...c) - Math.min(...c);
    const delta = (luminance(c) - bg) * (light ? -1 : 1);
    if (chroma >= 28 && distance(c, background) >= 48) {
      mask[p] = 2;
    } else if (delta >= 89) {
      mask[p] = 1;
      rows[y]++;
      cols[x]++;
    } else {
      continue;
    }
    rgb.set(c, 3 * p);
  }
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const p = y * width + x;
    if (mask[p] === 1 &&
        (rows[y] >= (inner.x1 - inner.x0 + 1) * 0.96 || cols[x] >= (inner.y1 - inner.y0 + 1) * 0.96)) {
      mask[p] = 0;
    }
  }

  const components: Component[] = [];
  for (let y = inner.y0; y <= inner.y1; y++) for (let x = inner.x0; x <= inner.x1; x++) {
    const p = y * width + x;
    if (!mask[p]) continue;
    const component: Component = { x0: x, x1: x, y0: y, y1: y, pixels: [p] };
    const queue = component.pixels;
    mask[p] = 0;
    for (let i = 0; i < queue.length; i++) {
      const at = queue[i];
      const cx = at % width;
      const cy = Math.floor(at / width);
      component.x0 = Math.min(component.x0, cx);
      component.x1 = Math.max(component.x1, cx);
      component.y0 = Math.min(component.y0, cy);
      component.y1 = Math.max(component.y1, cy);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const next = at + dy * width + dx;
        if (!mask[next] || (cx + dx < inner.x0 || cx + dx > inner.x1)) continue;
        if (
          Math.abs(rgb[3 * at] - rgb[3 * next]) > 43 ||
          Math.abs(rgb[3 * at + 1] - rgb[3 * next + 1]) > 43 ||
          Math.abs(rgb[3 * at + 2] - rgb[3 * next + 2]) > 43
        ) continue;
        mask[next] = 0;
        queue.push(next);
      }
    }
    if (queue.length >= 4) components.push(component);
  }
  return { components, width, height, frame };
}

export function rectangular(component: Component, plot: Box): boolean {
  const w = component.x1 - component.x0 + 1;
  const h = component.y1 - component.y0 + 1;
  return w >= Math.max(4, (plot.x1 - plot.x0) * 0.018) &&
    h >= Math.max(4, (plot.y1 - plot.y0) * 0.018) && component.pixels.length >= w * h * 0.82;
}

export function substantial(component: Component, plot: Box): boolean {
  return component.pixels.length >= Math.max(10, (plot.x1 - plot.x0) * (plot.y1 - plot.y0) * 0.00045) &&
    (component.x1 - component.x0 >= (plot.x1 - plot.x0) * 0.045 ||
     component.y1 - component.y0 >= (plot.y1 - plot.y0) * 0.055);
}

/** An antialiased edge can be disconnected from the solid bar by the color mask. */
export function barFringe(edge: Component, bar: Component, raster: Raster, frame: Frame): boolean {
  if (edge.x0 < bar.x0 - 1 || edge.x1 > bar.x1 + 1 || edge.y0 < bar.y0 - 1 || edge.y1 > bar.y1 + 1) {
    return false;
  }
  const fill = colorAt(raster, Math.round((bar.x0 + bar.x1) / 2), Math.round((bar.y0 + bar.y1) / 2));
  const delta = fill.map((channel, i) => channel - frame.background[i]);
  const norm = delta.reduce((sum, channel) => sum + channel ** 2, 0);
  if (!norm) return false;
  return edge.pixels.every(pixel => {
    const x = pixel % raster.width;
    const y = Math.floor(pixel / raster.width);
    if (Math.min(x - bar.x0, bar.x1 - x, y - bar.y0, bar.y1 - y) > 1) return false;
    const sample = colorAt(raster, x, y).map((channel, i) => channel - frame.background[i]);
    const opacity = sample.reduce((sum, channel, i) => sum + channel * delta[i], 0) / norm;
    return opacity >= 0 && opacity < 1 && sample.every((channel, i) => Math.abs(channel - opacity * delta[i]) <= 10);
  });
}
