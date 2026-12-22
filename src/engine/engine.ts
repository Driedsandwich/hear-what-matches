import { prepareCheck } from '../core/index.js';
import type { CheckResult, ClaimRow, Raster, Word } from '../core/index.js';
import { parseTable } from '../reader/table.js';
import type { ReaderTable } from '../reader/table.js';
import type { ModelBuffers } from './weights.js';

export type Backend = 'webgpu' | 'wasm';

export type EngineEvent =
  | { type: 'stage'; stage: 'ocr' | 'preflight' | 'model' | 'check' }
  | { type: 'download'; file: string; received: number; total: number; attempt: number }
  | { type: 'backend'; backend: Backend; threads: number }
  | { type: 'fallback'; reason: string }
  | { type: 'row'; index: number; row: ClaimRow };

export type EngineResult =
  | { status: 'refused'; backend: null; check: CheckResult & { status: 'refused' } }
  | {
    status: 'ok'; backend: Backend; threads: number; check: CheckResult; table: ReaderTable;
    rawTable: string; complete: boolean;
  };

export interface ReadOptions {
  signal?: AbortSignal;
  onEvent?: (event: EngineEvent) => void;
  /** Invoked after preflight succeeds, before a model is loaded. stored is true when no download is needed. */
  beforeModel?: (signal: AbortSignal, stored: boolean) => Promise<void>;
}

export interface ChartEngine {
  read(image: Blob, options?: ReadOptions): Promise<EngineResult>;
  cancel(): void;
  close(): Promise<void>;
}

interface Ocr {
  read(raster: Raster): Promise<Word[]>;
  close(): Promise<void>;
}

export interface Reader {
  threads: number;
  read(raster: Raster, onLine: (line: string) => void, signal: AbortSignal):
    Promise<{ table: string; complete: boolean }>;
  close(): void;
}

type Notify = (event: EngineEvent) => void;

export interface Dependencies {
  raster(image: Blob): Promise<Raster>;
  ocr(): Promise<Ocr>;
  stored(): Promise<boolean>;
  weights(notify: Notify, signal: AbortSignal): Promise<ModelBuffers>;
  reader(backend: Backend, weights: ModelBuffers, signal: AbortSignal): Promise<Reader>;
}

function abortable<T>(task: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
    void task.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

export function createEngine(deps: Dependencies, initialBackend: Backend): ChartEngine {
  let ocr: Promise<Ocr> | undefined;
  let loaded: Reader | undefined;
  let preferred = initialBackend;
  let active: { controller: AbortController; result: Promise<EngineResult> } | undefined;
  let closing: Promise<void> | undefined;

  async function run(image: Blob, signal: AbortSignal, { onEvent, beforeModel }: ReadOptions): Promise<EngineResult> {
    let callbackFailed = false;
    const notify: Notify = event => {
      signal.throwIfAborted();
      try {
        onEvent?.(event);
      } catch (error) {
        callbackFailed = true;
        throw error;
      }
      signal.throwIfAborted();
    };

    notify({ type: 'stage', stage: 'ocr' });
    const raster = await abortable(deps.raster(image), signal);
    signal.throwIfAborted();
    ocr ??= deps.ocr().catch(error => {
      ocr = undefined;
      throw error;
    });
    const words = await abortable(ocr.then(worker => {
      signal.throwIfAborted();
      return worker.read(raster);
    }), signal);
    notify({ type: 'stage', stage: 'preflight' });
    const check = prepareCheck(raster, words);
    const preflight = check({ rows: [] });
    if (preflight.status === 'refused') {
      return { status: 'refused', backend: null, check: { ...preflight, status: 'refused' } };
    }

    let weights: ModelBuffers | undefined;
    for (;;) {
      const backend = preferred;
      if (!loaded && !weights) {
        if (beforeModel) {
          const stored = await abortable(deps.stored(), signal);
          await abortable(beforeModel(signal, stored), signal);
        }
        notify({ type: 'stage', stage: 'model' });
        weights = await abortable(deps.weights(notify, signal), signal);
        signal.throwIfAborted();
      }
      let reading: { table: string; complete: boolean };
      const lines: string[] = [];
      let sent = 0;
      const rows = (table: ReaderTable) => {
        for (; sent < table.rows.length; sent++) {
          notify({ type: 'row', index: sent, row: { ...table.rows[sent] } });
        }
      };
      try {
        loaded ??= await deps.reader(backend, weights!, signal);
        notify({ type: 'backend', backend, threads: loaded.threads });
        reading = await loaded.read(raster, line => {
          lines.push(line);
          rows(parseTable(lines.join('\n')));
        }, signal);
      } catch (error) {
        loaded?.close();
        loaded = undefined;
        signal.throwIfAborted();
        if (backend === 'wasm' || callbackFailed) throw error;
        preferred = 'wasm';
        notify({ type: 'fallback', reason: error instanceof Error ? error.message : String(error) });
        continue;
      }

      const table = parseTable(reading.table);
      rows(table);
      notify({ type: 'stage', stage: 'check' });
      return {
        status: 'ok', backend, threads: loaded.threads,
        check: check({ title: table.title ?? undefined, rows: table.rows }),
        table, rawTable: reading.table, complete: reading.complete,
      };
    }
  }

  return {
    read(image, options = {}) {
      if (closing) return Promise.reject(new Error('The chart engine is closed'));
      if (active) return Promise.reject(new Error('The chart engine is already reading'));
      const controller = new AbortController();
      const { signal } = options;
      const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
      const result = Promise.resolve().then(() => run(image, combined, options))
        .finally(() => { active = undefined; });
      active = { controller, result };
      return result;
    },
    cancel() { active?.controller.abort(); },
    close() {
      if (!closing) {
        active?.controller.abort();
        closing = (async () => {
          await active?.result.catch(() => {});
          loaded?.close();
          loaded = undefined;
          const worker = await ocr?.catch(() => undefined);
          ocr = undefined;
          await worker?.close();
        })();
      }
      return closing;
    },
  };
}
