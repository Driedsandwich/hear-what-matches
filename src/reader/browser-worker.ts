/// <reference lib="webworker" />
import type * as Ort from 'onnxruntime-web';
import { preprocess } from './preprocess.js';
import { DePlotReader } from './reader.js';

interface ProbeGpu {
  requestAdapter(): Promise<{ info?: { description?: string; vendor?: string } } | null>;
}
type Request =
  | { type: 'load'; encoder: string; decoder: string; backend: 'wasm' | 'webgpu'; threads: number }
  | { type: 'image'; file: string; image: Blob; maxPatches: number; trim: boolean };

const worker = self as unknown as DedicatedWorkerGlobalScope;
const url = (path: string) => new URL(path, new URL('../', worker.location.href)).href;
let reader: DePlotReader | undefined;
let promptBitmap: Uint8Array;
let busy = false;

async function fetchAsset(path: string) {
  const response = await fetch(url(path));
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response;
}

async function run(request: Request) {
  if (request.type === 'load') {
    if (reader) throw new Error('The reader is already loaded');
    const started = performance.now();
    const isolated = worker.crossOriginIsolated;
    const threads = isolated ? request.threads : 1;
    let gpuInfo = null;
    if (request.backend === 'webgpu') {
      const gpu = (worker.navigator as WorkerNavigator & { gpu?: ProbeGpu }).gpu;
      const adapter = await gpu?.requestAdapter();
      if (!adapter) throw new Error(`WebGPU adapter unavailable (navigator.gpu: ${Boolean(gpu)})`);
      // GPUAdapterInfo cannot be cloned into a message, so copy the one field that is reported.
      gpuInfo = { vendor: adapter.info?.vendor };
    }
    const module = request.backend === 'wasm' ? 'ort.min.mjs' : 'ort.webgpu.min.mjs';
    const ort = await import(url(`ort/${module}`)) as typeof Ort;
    ort.env.wasm.numThreads = threads;
    ort.env.wasm.wasmPaths = url('ort/');
    const [promptResponse, vocabResponse] = await Promise.all([
      fetchAsset('assets/prompt.raw'), fetchAsset('assets/pieces.json'),
    ]);
    promptBitmap = new Uint8Array(await promptResponse.arrayBuffer());
    const pieces: string[] = await vocabResponse.json();
    reader = await DePlotReader.create(ort, url(request.encoder), url(request.decoder), pieces, {
      executionProviders: [request.backend],
    });
    worker.postMessage({
      type: 'loaded', seconds: (performance.now() - started) / 1000,
      isolated, sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined',
      threads: ort.env.wasm.numThreads, gpuInfo,
    });
    return;
  }
  if (!reader) throw new Error('Load the reader first');
  const start = performance.now();
  const image = await createImageBitmap(request.image, { imageOrientation: 'none', colorSpaceConversion: 'none' });
  try {
    const canvas = new OffscreenCanvas(image.width, image.height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('A 2D canvas is required');
    // Composite transparent user PNGs on white, as in a document.
    context.fillStyle = 'white';
    context.fillRect(0, 0, image.width, image.height);
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height);
    const patches = preprocess(pixels, promptBitmap, request.maxPatches, request.trim);
    const preprocessMs = performance.now() - start;
    const result = await reader.read(patches, line => {
      worker.postMessage({ type: 'line', file: request.file, line });
    });
    worker.postMessage({
      type: 'result', file: request.file, seconds: (performance.now() - start) / 1000,
      preprocessMs, count: patches.count, slots: patches.mask.length, ...result,
    });
  } finally {
    image.close();
  }
}

worker.onmessage = (event: MessageEvent<Request>) => {
  if (busy) {
    worker.postMessage({ type: 'error', message: 'The reader is busy' });
    return;
  }
  busy = true;
  void run(event.data).catch((error: unknown) => {
    worker.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }).finally(() => {
    busy = false;
  });
};
