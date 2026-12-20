import { readFile } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import type { Raster } from '../src/core/index.js';

export async function loadRaster(path: string | URL): Promise<Raster> {
  const bytes = await readFile(path);
  const decoded = bytes[0] === 0xff && bytes[1] === 0xd8 ? jpeg.decode(bytes) : PNG.sync.read(bytes);
  return { width: decoded.width, height: decoded.height, data: new Uint8ClampedArray(decoded.data) };
}
