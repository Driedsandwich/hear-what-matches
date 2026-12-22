import type { Raster } from '../core/index.js';
import { createChartOcr } from '../ocr/index.js';
import { openReader } from './browser-reader.js';
import { createEngine } from './engine.js';
import type { ChartEngine } from './engine.js';
import { int4Weights, loadWeight, weightsStored } from './weights.js';

export type { Backend, ChartEngine, EngineEvent, EngineResult, ReadOptions } from './engine.js';

export interface EngineOptions {
  /** Directory containing tess/, ort/, and assets/. Defaults to the page origin. */
  assetsBaseUrl?: string | URL;
  /** Directory containing encoder.onnx and decoder.onnx. Can be on a CORS origin. */
  modelsBaseUrl?: string | URL;
  /** Set when each weight is split into numbered parts of this size (encoder.onnx.000, …). */
  modelPartBytes?: number;
  /** auto tries WebGPU first and can switch to WASM. */
  backend?: 'auto' | 'wasm';
  /** Number of WASM threads when cross-origin isolated. Defaults to at most four. */
  threads?: number;
}

async function decodeRaster(blob: Blob): Promise<Raster> {
  const [first, second] = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (first === 0xff && second === 0xd8) {
    // Use the same JPEG decoder as the Node checker, including its color conversion.
    const { decode } = await import('jpeg-js');
    const { width, height, data } = decode(await blob.arrayBuffer(), { useTArray: true });
    return { width, height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength) };
  }
  const image = await createImageBitmap(blob, { imageOrientation: 'none', colorSpaceConversion: 'none' });
  try {
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('A 2D canvas is required');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  } finally {
    image.close();
  }
}

function directory(value: string | URL, relativeTo: string | URL): URL {
  const url = new URL(value, relativeTo);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

export function createChartEngine(options: EngineOptions = {}): ChartEngine {
  const assets = directory(options.assetsBaseUrl ?? '/', document.baseURI);
  const models = directory(options.modelsBaseUrl ?? 'models/int4/', assets);
  const asset = (path: string) => new URL(path, assets).href;
  const threads = options.threads ?? Math.min(4, navigator.hardwareConcurrency || 1);
  if (!Number.isSafeInteger(threads) || threads < 1) throw new RangeError('threads must be a positive integer');

  return createEngine({
    raster: decodeRaster,
    ocr: () => createChartOcr({
      workerPath: asset('tess/worker.min.js'),
      corePath: asset('tess/tesseract-core-lstm.wasm.js'),
      wasmPath: asset('tess/tesseract-core-lstm.wasm'),
      langPath: asset('tess/lang/'),
      workerBlobURL: false,
      cacheMethod: 'none',
    }),
    stored: () => weightsStored(Object.values(int4Weights).map(weight => new URL(weight.file, models).href)),
    async weights(notify, signal) {
      const load = (weight: typeof int4Weights.encoder | typeof int4Weights.decoder) =>
        loadWeight(new URL(weight.file, models).href, weight, signal, (received, attempt) =>
          notify({ type: 'download', file: weight.file, received, total: weight.bytes, attempt }),
        undefined, undefined, options.modelPartBytes);
      const encoder = await load(int4Weights.encoder);
      const decoder = await load(int4Weights.decoder);
      return { encoder, decoder };
    },
    reader: (backend, weights, signal) => openReader(backend, weights, assets.href, threads, signal),
  }, options.backend === 'wasm' ? 'wasm' : 'webgpu');
}
