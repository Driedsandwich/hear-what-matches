import { backgroundColor, colorAt, luminance, median } from '../core/raster.js';
import type { Box, Raster } from '../core/types.js';

interface Glyph extends Box {
  count: number;
}

/** Find text-sized ink throughout the raster. Narrow glyphs and punctuation survive. */
export function textRegions(raster: Raster): Box[] {
  const { width, height } = raster;
  const size = Math.min(width, height);
  const background = luminance(backgroundColor(raster));
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const color = colorAt(raster, x, y);
    if (Math.abs(luminance(color) - background) >= 52) mask[y * width + x] = 1;
  }
  const glyphs: Glyph[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const box = { x0: x, y0: y, x1: x + 1, y1: y + 1, count: 0 };
    const queue = [i];
    mask[i] = 0;
    for (const p of queue) {
      const x = p % width;
      const y = Math.floor(p / width);
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x + 1);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y + 1);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const q = p + dy * width + dx;
        if (x + dx < 0 || x + dx >= width || !mask[q]) continue;
        mask[q] = 0;
        queue.push(q);
      }
    }
    box.count = queue.length;
    const w = box.x1 - box.x0;
    const h = box.y1 - box.y0;
    if (w <= Math.max(15, size * 0.08) && h <= Math.max(18, size * 0.085) &&
        w <= Math.max(10, h * 3.1) && (box.count >= 2 || size < 540)) glyphs.push(box);
  }
  const textHeight = median(glyphs.filter(g => g.y1 - g.y0 >= 5).map(g => g.y1 - g.y0)) || 9;
  const regions: Glyph[] = [];
  for (const glyph of glyphs.sort((a, b) => a.x0 - b.x0 || a.y0 - b.y0)) {
    const h = glyph.y1 - glyph.y0;
    const nearby = regions.filter(r => {
      const rh = r.y1 - r.y0;
      const gap = glyph.x0 - r.x1;
      const scale = Math.max(h, rh, textHeight * 0.7);
      return gap <= scale * 0.83 && glyph.x1 >= r.x0 - scale * 0.83 &&
        glyph.y0 <= r.y1 + scale * 0.22 && glyph.y1 >= r.y0 - scale * 0.22 &&
        Math.max(glyph.y1, r.y1) - Math.min(glyph.y0, r.y0) <= scale * 1.36;
    });
    if (!nearby.length) {
      regions.push(glyph);
      continue;
    }
    const box = nearby[0];
    for (const g of [glyph, ...nearby.slice(1)]) {
      box.x0 = Math.min(box.x0, g.x0);
      box.x1 = Math.max(box.x1, g.x1);
      box.y0 = Math.min(box.y0, g.y0);
      box.y1 = Math.max(box.y1, g.y1);
      box.count += g.count;
      if (g !== glyph) regions.splice(regions.indexOf(g), 1);
    }
  }
  return regions.filter(r => r.y1 - r.y0 >= Math.max(5, textHeight * 0.47) &&
    r.count >= 5 && r.x1 - r.x0 >= 2).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
}
