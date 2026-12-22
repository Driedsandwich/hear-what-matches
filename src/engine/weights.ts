export const int4Weights = {
  encoder: {
    file: 'encoder.onnx',
    bytes: 87_729_820,
    sha256: '3693a12440e7130c0cd8372e1be58f71d5f9b327914fd8b5c388ed8caff06041',
  },
  decoder: {
    file: 'decoder.onnx',
    bytes: 240_825_948,
    sha256: '064c3388a4a9cfad12f81c08d189d02aba22e1fa52bdb09fabb61fefc0aab831',
  },
} as const;

export interface Weight {
  file: string;
  bytes: number;
  sha256: string;
}

export type ModelBuffers = Record<keyof typeof int4Weights, Uint8Array<ArrayBuffer>>;
export const weightCacheName = 'chart-engine-deplot-int4-v1';

class IntegrityError extends Error {}

interface WeightStorage {
  open(name: string): Promise<Pick<Cache, 'match' | 'put' | 'delete'>>;
}

async function verifiedBytes(
  response: Response, weight: Weight, signal: AbortSignal, progress?: (bytes: number) => void,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!response.body) throw new IntegrityError(`${weight.file}: empty body`);
  const stream = response.body.getReader();
  const stop = () => { void stream.cancel(signal.reason).catch(() => {}); };
  signal.addEventListener('abort', stop, { once: true });
  let ended = false;
  try {
    signal.throwIfAborted();
    const output = new Uint8Array(weight.bytes);
    let received = 0;
    for (;;) {
      const { done, value } = await stream.read();
      signal.throwIfAborted();
      if (done) {
        ended = true;
        break;
      }
      if (received + value.length > weight.bytes) throw new IntegrityError(`${weight.file}: too many bytes`);
      output.set(value, received);
      received += value.length;
      progress?.(received);
    }
    if (received !== weight.bytes) throw new IntegrityError(`${weight.file}: incorrect byte count`);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', output));
    signal.throwIfAborted();
    const hex = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== weight.sha256) throw new IntegrityError(`${weight.file}: incorrect SHA-256`);
    return output;
  } finally {
    // Release the connection even if a response exceeds its expected size.
    if (!ended) await stream.cancel().catch(() => {});
    stream.releaseLock();
    signal.removeEventListener('abort', stop);
  }
}

/** Joins file.000, file.001, … into one response, for static hosts with a file size limit. */
async function fetchParts(
  url: string, weight: Weight, partBytes: number, signal: AbortSignal, fetchAsset: typeof fetch,
): Promise<Response> {
  const count = Math.ceil(weight.bytes / partBytes);
  const get = async (index: number) => {
    const response = await fetchAsset(`${url}.${String(index).padStart(3, '0')}`,
      { mode: 'cors', credentials: 'omit', cache: 'no-store', signal });
    if (!response.ok || !response.body) throw new Error(`${weight.file} part ${index}: HTTP ${response.status}`);
    return response.body.getReader();
  };
  let reader = await get(0);
  let index = 0;
  return new Response(new ReadableStream<Uint8Array>({
    async pull(controller) {
      for (;;) {
        const { done, value } = await reader.read();
        if (!done) {
          controller.enqueue(value);
          return;
        }
        if (++index === count) {
          controller.close();
          return;
        }
        reader = await get(index);
      }
    },
    cancel: reason => reader.cancel(reason),
  }));
}

/** True when every weight is already in this browser's storage. */
export async function weightsStored(
  urls: string[], storage: WeightStorage | undefined = globalThis.caches,
): Promise<boolean> {
  try {
    const cache = await storage?.open(weightCacheName);
    if (!cache) return false;
    return (await Promise.all(urls.map(url => cache.match(url)))).every(Boolean);
  } catch {
    return false;
  }
}

export async function loadWeight(
  url: string, weight: Weight, signal: AbortSignal, progress: (received: number, attempt: number) => void,
  storage: WeightStorage | undefined = globalThis.caches, fetchAsset = globalThis.fetch,
  partBytes?: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const cache = await storage?.open(weightCacheName).catch(() => undefined);
  const cached = await cache?.match(url).catch(() => undefined);
  signal.throwIfAborted();
  if (cached) {
    try {
      return await verifiedBytes(cached, weight, signal);
    } catch {
      signal.throwIfAborted();
      await cache?.delete(url).catch(() => {});
    }
  }

  const attempts = cached ? 1 : 2;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    signal.throwIfAborted();
    progress(0, attempt);
    const response = partBytes ? await fetchParts(url, weight, partBytes, signal, fetchAsset)
      : await fetchAsset(url, { mode: 'cors', credentials: 'omit', cache: 'no-store', signal });
    if (!response.ok) throw new Error(`${weight.file}: HTTP ${response.status}`);
    let bytes: Uint8Array<ArrayBuffer>;
    try {
      bytes = await verifiedBytes(response, weight, signal, received => progress(received, attempt));
    } catch (error) {
      if (error instanceof IntegrityError && attempt < attempts) continue;
      throw error;
    }
    await cache?.put(url, new Response(bytes)).catch(() => {});
    signal.throwIfAborted();
    return bytes;
  }
  throw new Error(`${weight.file}: download failed`);
}
