import { readFile } from 'node:fs/promises';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import type { Raster } from '../core/index.js';

export class ImageInputError extends Error {}

export async function loadRaster(input: string | URL | Uint8Array): Promise<Raster> {
  let bytes: Uint8Array;
  try {
    bytes = input instanceof Uint8Array ? input : await readFile(input);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    throw new ImageInputError(`Could not read the image file${code ? ` (${code})` : ''}.`, { cause: error });
  }

  try {
    const decoded = bytes[0] === 0xff && bytes[1] === 0xd8
      ? jpeg.decode(bytes) : PNG.sync.read(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    return { width: decoded.width, height: decoded.height, data: new Uint8ClampedArray(decoded.data) };
  } catch (error) {
    throw new ImageInputError('Provide a readable PNG or JPEG image.', { cause: error });
  }
}
