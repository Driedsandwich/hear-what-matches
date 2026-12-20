import type { Backend, Reader } from './engine.js';
import type { ReaderReply, ReaderRequest } from './reader-worker.js';
import type { ModelBuffers } from './weights.js';

export async function openReader(
  backend: Backend, weights: ModelBuffers, assets: string, threads: number, signal: AbortSignal,
): Promise<Reader> {
  signal.throwIfAborted();
  const worker = new Worker(new URL('./reader-worker.js', import.meta.url), { type: 'module' });
  let closed = false;
  let failPending: ((error: unknown) => void) | undefined;
  function close() {
    if (!closed) worker.terminate();
    closed = true;
  }
  function fail(error: unknown) {
    close();
    failPending?.(error);
  }
  worker.onerror = event => fail(new Error(event.message || 'DePlot worker failed'));
  worker.onmessageerror = () => fail(new Error('Could not read DePlot worker reply'));

  function request<T extends 'loaded' | 'result'>(
    message: ReaderRequest, expected: T, signal: AbortSignal,
    onLine?: (line: string) => void, transfer: Transferable[] = [],
  ): Promise<Extract<ReaderReply, { type: T }>> {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      if (closed) throw new Error('The DePlot worker is closed');
      const finish = () => {
        worker.onmessage = null;
        failPending = undefined;
        signal.removeEventListener('abort', abort);
      };
      const abort = () => fail(signal.reason);
      failPending = error => { finish(); reject(error); };
      signal.addEventListener('abort', abort, { once: true });
      worker.onmessage = ({ data }: MessageEvent<ReaderReply>) => {
        try {
          if (data.type === 'error') throw new Error(data.message);
          if (data.type === 'line') onLine?.(data.line);
          if (data.type === expected) {
            finish();
            resolve(data as Extract<ReaderReply, { type: T }>);
          }
        } catch (error) {
          fail(error);
        }
      };
      try {
        worker.postMessage(message, transfer);
      } catch (error) {
        fail(error);
      }
    });
  }

  // Keep the original bytes for a possible WASM retry after a WebGPU failure.
  const transfer = backend === 'wasm' ? [weights.encoder.buffer, weights.decoder.buffer] : [];
  try {
    const loaded = await request({ type: 'load', backend, weights, assets, threads }, 'loaded', signal, undefined, transfer);
    return {
      threads: loaded.threads, close,
      read: (raster, onLine, signal) => request({ type: 'read', raster }, 'result', signal, onLine),
    };
  } catch (error) {
    close();
    throw error;
  }
}
