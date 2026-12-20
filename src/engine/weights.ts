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

export async function loadWeight(
  url: string, weight: Weight, signal: AbortSignal, progress: (received: number, attempt: number) => void,
  storage: WeightStorage | undefined = globalThis.caches, fetchAsset = globalThis.fetch,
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
    const response = await fetchAsset(url, { mode: 'cors', credentials: 'omit', cache: 'no-store', signal });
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
