import { colorAt, luminance } from '../core/raster.js';
import type { Box, Raster } from '../core/types.js';

/** Tesseract accepts BMP bytes in both worker implementations. */
export function bitmap(raster: Raster, box: Box, scale: number, light: boolean): Uint8Array<ArrayBuffer> {
  const pad = 12;
  const width = (box.x1 - box.x0) * scale + 2 * pad;
  const height = (box.y1 - box.y0) * scale + 2 * pad;
  const stride = Math.ceil(width * 3 / 4) * 4;
  const bytes = new Uint8Array(54 + stride * height);
  const header = new DataView(bytes.buffer);
  header.setUint16(0, 0x4d42, true);
  header.setUint32(2, bytes.length, true);
  header.setUint32(10, 54, true);
  header.setUint32(14, 40, true);
  header.setInt32(18, width, true);
  header.setInt32(22, height, true);
  header.setUint16(26, 1, true);
  header.setUint16(28, 24, true);
  bytes.fill(255, 54);
  const shades = new Uint8Array((box.x1 - box.x0) * (box.y1 - box.y0));
  const sourceWidth = box.x1 - box.x0;
  const sourceHeight = box.y1 - box.y0;
  for (let y = 0; y < sourceHeight; y++) for (let x = 0; x < sourceWidth; x++) {
    const luma = luminance(colorAt(raster, box.x0 + x, box.y0 + y));
    shades[y * sourceWidth + x] = light ? luma : 255 - luma;
  }
  const sample = (x: number, y: number) => x < 0 || y < 0 || x >= sourceWidth || y >= sourceHeight
    ? 255 : shades[y * sourceWidth + x];
  for (let y = 0; y < sourceHeight * scale; y++) for (let x = 0; x < sourceWidth * scale; x++) {
    const sx = (x + 0.5) / scale - 0.5;
    const sy = (y + 0.5) / scale - 0.5;
    const left = Math.floor(sx);
    const top = Math.floor(sy);
    const h = sx - left;
    const v = sy - top;
    const upper = sample(left, top) * (1 - h) + sample(left + 1, top) * h;
    const lower = sample(left, top + 1) * (1 - h) + sample(left + 1, top + 1) * h;
    const target = 54 + (height - y - pad - 1) * stride + (x + pad) * 3;
    bytes.fill(Math.round(upper * (1 - v) + lower * v), target, target + 3);
  }
  return bytes;
}

export function imageInput(bytes: Uint8Array<ArrayBuffer>): Blob | Buffer {
  return typeof Buffer !== 'undefined' && typeof window === 'undefined'
    ? Buffer.from(bytes.buffer)
    : new Blob([bytes], { type: 'image/bmp' });
}
