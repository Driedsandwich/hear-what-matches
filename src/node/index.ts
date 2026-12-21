import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { prepareCheck } from '../core/index.js';
import { createChartOcr } from '../ocr/index.js';
import type { ChartOcr } from '../ocr/index.js';
import { parseTable } from '../reader/table.js';
import { loadRaster } from './image.js';
import { openWasmReader } from './reader.js';
import type { ModelOptions, TableReader } from './reader.js';
import { reportChart } from './result.js';
import type { ChartResult } from './result.js';

export type { ChartResult } from './result.js';
export type { TableReader } from './reader.js';

export interface NodeChartOptions extends ModelOptions {
  openReader?: () => Promise<TableReader>;
}

export type ImageInput = string | URL | Uint8Array;

export interface NodeChartChecker {
  check(image: ImageInput): Promise<ChartResult>;
  close(): Promise<void>;
}

const require = createRequire(import.meta.url);

export function createNodeChartChecker(options: NodeChartOptions = {}): NodeChartChecker {
  let ocr: ChartOcr | undefined;
  let reader: TableReader | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  let closing: Promise<void> | undefined;
  const openReader = options.openReader ?? (() => openWasmReader(options));

  async function run(image: ImageInput): Promise<ChartResult> {
    const raster = await loadRaster(image);
    ocr ??= await createChartOcr({
      cacheMethod: 'none',
      langPath: join(dirname(require.resolve('@tesseract.js-data/eng')), '4.0.0_best_int'),
    });
    const check = prepareCheck(raster, await ocr.read(raster));
    const preflight = check({ rows: [] });
    if (preflight.status === 'refused') return reportChart(preflight);

    reader ??= await openReader();
    let rawTable: string;
    try {
      rawTable = await reader.read(raster);
    } catch (error) {
      const failedReader = reader;
      reader = undefined;
      await failedReader.close().catch(() => {});
      throw error;
    }
    const table = parseTable(rawTable);
    return reportChart(check({ title: table.title ?? undefined, rows: table.rows }));
  }

  return {
    check(image) {
      if (closing) return Promise.reject(new Error('The chart checker is closed.'));
      const result = queue.then(() => run(image));
      queue = result.catch(() => {});
      return result;
    },
    close() {
      closing ??= queue.then(async () => {
        try {
          await reader?.close();
        } finally {
          await ocr?.close();
        }
      });
      return closing;
    },
  };
}

export async function checkChart(image: ImageInput, options: NodeChartOptions = {}): Promise<ChartResult> {
  const checker = createNodeChartChecker(options);
  try {
    return await checker.check(image);
  } finally {
    await checker.close();
  }
}
