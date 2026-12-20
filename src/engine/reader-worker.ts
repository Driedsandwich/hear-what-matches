/// <reference lib="webworker" />
import type * as Ort from 'onnxruntime-web';
import type { Raster } from '../core/index.js';
import { preprocess } from '../reader/preprocess.js';
import { DePlotReader } from '../reader/reader.js';
import type { Backend } from './engine.js';
import type { ModelBuffers } from './weights.js';

export type ReaderRequest =
  | { type: 'load'; backend: Backend; weights: ModelBuffers; assets: string; threads: number }
  | { type: 'read'; raster: Raster };
export type ReaderReply =
  | { type: 'loaded'; threads: number }
  | { type: 'line'; line: string }
  | { type: 'result'; table: string; complete: boolean }
  | { type: 'error'; message: string };

const worker = self as unknown as DedicatedWorkerGlobalScope;
const reply = (message: ReaderReply) => worker.postMessage(message);
let reader: DePlotReader;
let prompt: Uint8Array;

async function run(request: ReaderRequest) {
  if (request.type === 'read') {
    const result = await reader.read(preprocess(request.raster, prompt), line => reply({ type: 'line', line }));
    reply({ type: 'result', table: result.table, complete: result.complete });
    return;
  }

  if (request.backend === 'webgpu') {
    const navigator = worker.navigator as WorkerNavigator & { gpu?: { requestAdapter(): Promise<unknown> } };
    if (!await navigator.gpu?.requestAdapter()) throw new Error('WebGPU adapter unavailable');
  }
  const asset = (path: string) => new URL(path, request.assets).href;
  const module = request.backend === 'webgpu' ? 'ort.webgpu.min.mjs' : 'ort.min.mjs';
  const ort = await import(asset(`ort/${module}`)) as typeof Ort;
  ort.env.wasm.numThreads = worker.crossOriginIsolated ? request.threads : 1;
  ort.env.wasm.wasmPaths = asset('ort/');
  const fetchAsset = async (path: string) => {
    const response = await fetch(asset(path));
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response;
  };
  const [promptResponse, piecesResponse] = await Promise.all([
    fetchAsset('assets/prompt.raw'), fetchAsset('assets/pieces.json'),
  ]);
  prompt = new Uint8Array(await promptResponse.arrayBuffer());
  const pieces: string[] = await piecesResponse.json();
  reader = await DePlotReader.create(ort, request.weights.encoder, request.weights.decoder, pieces, {
    executionProviders: [request.backend], enableCpuMemArena: true,
  });
  reply({ type: 'loaded', threads: ort.env.wasm.numThreads });
}

worker.onmessage = ({ data }: MessageEvent<ReaderRequest>) => {
  void run(data).catch(error => reply({ type: 'error', message: error instanceof Error ? error.message : String(error) }));
};
