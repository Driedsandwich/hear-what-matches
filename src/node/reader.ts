import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Raster } from '../core/index.js';
import { int4Weights } from '../engine/weights.js';
import { preprocess } from '../reader/preprocess.js';
import { DePlotReader } from '../reader/reader.js';

export interface ModelOptions {
  modelsDir?: string;
  piecesPath?: string;
}

export interface TableReader {
  read(raster: Raster): Promise<string>;
  close(): Promise<void>;
}

export async function openWasmReader(options: ModelOptions): Promise<TableReader> {
  const modelsDir = options.modelsDir ?? process.env.CHART_MODELS_DIR;
  const piecesPath = options.piecesPath ?? process.env.CHART_PIECES_PATH;
  if (!modelsDir || !piecesPath) {
    throw new Error('Set CHART_MODELS_DIR and CHART_PIECES_PATH to use the DePlot reader.');
  }
  const prompt = await readFile(new URL('../../assets/reader/prompt.raw', import.meta.url));
  const pieces: unknown = JSON.parse(await readFile(piecesPath, 'utf8'));
  if (!Array.isArray(pieces) || pieces.length === 0 || !pieces.every(piece => typeof piece === 'string')) {
    throw new Error('DePlot vocabulary must be a JSON array of strings.');
  }

  const ort = await import('onnxruntime-web');
  ort.env.wasm.numThreads = 1;
  const reader = await DePlotReader.create(
    ort, join(modelsDir, int4Weights.encoder.file), join(modelsDir, int4Weights.decoder.file), pieces,
    { executionProviders: ['wasm'], enableCpuMemArena: true },
  );
  return {
    async read(raster) { return (await reader.read(preprocess(raster, prompt))).table; },
    close: () => reader.release(),
  };
}
