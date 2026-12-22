import assert from 'node:assert/strict';
import { test } from '@vitest/runner';
import type { Raster, Word } from '../src/core/index.js';
import { createEngine } from '../src/engine/engine.js';
import type { Backend, Dependencies, EngineEvent, Reader } from '../src/engine/engine.js';
import { loadWeight, weightsStored } from '../src/engine/weights.js';

const blob = new Blob();
const lines = ['TITLE | Sample', 'Name | Value', 'Alpha | 35', 'Beta | 70', 'Gamma | 58'];
const table = lines.join('\n');

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(done => { resolve = done; });
  return { promise, resolve };
}

function chart() {
  const raster: Raster = { width: 200, height: 150, data: new Uint8ClampedArray(200 * 150 * 4).fill(255) };
  function fill(x0: number, y0: number, x1: number, y1: number) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) raster.data.set([10, 10, 10], (y * 200 + x) * 4);
    }
  }
  fill(32, 16, 32, 116);
  fill(32, 116, 182, 116);
  const words: Word[] = [];
  for (const [y, text] of [[16, '100'], [66, '50'], [116, '0']] as const) {
    fill(28, y, 32, y);
    words.push({ x0: 10, x1: 24, y0: y - 4, y1: y + 4, text, conf: 95 });
  }
  for (const [x, text, value] of [[59, 'Alpha', 35], [107, 'Beta', 70], [155, 'Gamma', 58]] as const) {
    fill(x, 116, x, 120);
    fill(x - 10, 116 - value, x + 10, 115);
    words.push({ x0: x - 7, x1: x + 7, y0: 124, y1: 133, text, conf: 95 });
  }
  return { raster, words };
}

function fakes(overrides: Partial<Dependencies> = {}) {
  const { raster, words } = chart();
  const calls = { ocr: 0, reads: 0, weights: 0, readers: [] as Backend[], ocrClosed: 0, readersClosed: 0 };
  const getReader = async (backend: Backend): Promise<Reader> => {
    calls.readers.push(backend);
    return {
      threads: 1,
      async read(_raster, onLine) {
        for (const line of lines) onLine(line);
        return { table, complete: true };
      },
      close() { calls.readersClosed++; },
    };
  };
  const deps: Dependencies = {
    raster: async () => raster,
    ocr: async () => {
      calls.ocr++;
      return {
        async read() { calls.reads++; return words; },
        async close() { calls.ocrClosed++; },
      };
    },
    stored: async () => false,
    async weights() { calls.weights++; return { encoder: new Uint8Array(0), decoder: new Uint8Array(0) }; },
    reader: getReader,
    ...overrides,
  };
  return { deps, calls, getReader };
}

test('engine refuses an image before loading any model even with an OCR worker open', async () => {
  const { deps, calls } = fakes();
  const ocr = deps.ocr;
  deps.ocr = async () => ({ ...await ocr(), read: async () => [] });
  const engine = createEngine(deps, 'webgpu');
  try {
    const result = await engine.read(blob, {
      beforeModel: async () => assert.fail('A preflight refusal must skip the model gate'),
    });
    assert.equal(result.status, 'refused');
    assert.equal(result.check.reason, 'no-readable-text');
    assert.equal(result.backend, null);
    assert.equal(calls.ocr, 1);
    assert.equal(calls.weights, 0);
    assert.deepEqual(calls.readers, []);
  } finally {
    await engine.close();
  }
});

test('engine pauses after preflight until the caller allows model loading', async () => {
  const { deps, calls } = fakes();
  const engine = createEngine(deps, 'wasm');
  const gate = deferred<void>();
  const reached = deferred<void>();
  const events: EngineEvent[] = [];
  try {
    const read = engine.read(blob, {
      beforeModel() {
        reached.resolve();
        return gate.promise;
      },
      onEvent: event => events.push(event),
    });
    await reached.promise;
    assert.deepEqual(events, [{ type: 'stage', stage: 'ocr' }, { type: 'stage', stage: 'preflight' }]);
    assert.equal(calls.weights, 0);
    gate.resolve();
    assert.equal((await read).status, 'ok');
    assert.equal(calls.weights, 1);
    await engine.read(blob, { beforeModel: async () => assert.fail('The loaded reader needs no gate') });
    assert.equal(calls.weights, 1);
  } finally {
    await engine.close();
  }
});

test('engine cancels at the model gate without fetching weights', async () => {
  const { deps, calls } = fakes();
  const engine = createEngine(deps, 'wasm');
  const reached = deferred<void>();
  const gate = deferred<void>();
  try {
    const read = engine.read(blob, {
      beforeModel() {
        reached.resolve();
        return gate.promise;
      },
    });
    await reached.promise;
    engine.cancel();
    await assert.rejects(read, { name: 'AbortError' });
    assert.equal(calls.weights, 0);
    assert.equal((await engine.read(blob)).status, 'ok');
  } finally {
    gate.resolve();
    await engine.close();
  }
});

test('engine cancels in the middle of row streaming and accepts the next image', async () => {
  const { deps, calls } = fakes();
  const engine = createEngine(deps, 'wasm');
  const events: EngineEvent[] = [];
  try {
    await assert.rejects(engine.read(blob, {
      onEvent(event) {
        events.push(event);
        if (event.type === 'row') engine.cancel();
      },
    }), { name: 'AbortError' });
    assert.deepEqual(events.filter(event => event.type === 'row').map(event => event.index), [0]);
    assert.equal(calls.readersClosed, 1);
    const next = await engine.read(new Blob(['second']));
    assert.equal(next.status, 'ok');
    assert.deepEqual(next.check.rows.map(row => row.status), ['match', 'match', 'match']);
  } finally {
    await engine.close();
  }
});

test('engine stops waiting for an in-flight OCR after its caller aborts', async () => {
  const { deps, calls } = fakes();
  const { words } = chart();
  const started = deferred<void>();
  const pending = deferred<Word[]>();
  const ocr = deps.ocr;
  deps.ocr = async () => {
    const worker = await ocr();
    return {
      ...worker,
      read() {
        started.resolve();
        return pending.promise;
      },
    };
  };
  const engine = createEngine(deps, 'wasm');
  const controller = new AbortController();
  try {
    const read = engine.read(blob, { signal: controller.signal });
    await started.promise;
    controller.abort();
    await assert.rejects(read, { name: 'AbortError' });
    assert.equal(calls.weights, 0);
    pending.resolve(words);
    assert.equal((await engine.read(blob)).status, 'ok');
    assert.equal(calls.ocr, 1);
  } finally {
    pending.resolve(words);
    await engine.close();
  }
});

test('engine reuses initialized OCR and WASM across two reads and closes them once', async () => {
  const { deps, calls } = fakes();
  const engine = createEngine(deps, 'wasm');
  const rows: EngineEvent[] = [];
  try {
    const first = await engine.read(blob);
    const second = await engine.read(new Blob(['second']), {
      onEvent(event) { if (event.type === 'row') rows.push(event); },
    });
    assert.deepEqual(second, first);
    assert.equal(first.status, 'ok');
    assert.equal(first.check.axes?.kind, 'vbar');
    assert.equal(rows.length, 3);
    assert.equal(calls.ocr, 1);
    assert.equal(calls.reads, 2);
    assert.equal(calls.weights, 1);
    assert.deepEqual(calls.readers, ['wasm']);
  } finally {
    await Promise.all([engine.close(), engine.close()]);
  }
  assert.equal(calls.ocrClosed, 1);
  assert.equal(calls.readersClosed, 1);
  await assert.rejects(engine.read(blob), /closed/);
});

test('engine retries a WebGPU failure in WASM and identifies the active backend', async () => {
  const { deps, calls, getReader } = fakes();
  deps.reader = async backend => {
    const reader = await getReader(backend);
    if (backend === 'webgpu') {
      reader.read = async (_raster, onLine) => {
        for (const line of lines.slice(0, 3)) onLine(line);
        throw new Error('device lost');
      };
    }
    return reader;
  };
  const engine = createEngine(deps, 'webgpu');
  const events: EngineEvent[] = [];
  try {
    const result = await engine.read(blob, { onEvent: event => events.push(event) });
    assert.equal(result.backend, 'wasm');
    assert.deepEqual(calls.readers, ['webgpu', 'wasm']);
    assert.equal(calls.weights, 1);
    assert.equal(calls.readersClosed, 1);
    const fallback = events.findIndex(event => event.type === 'fallback');
    assert.deepEqual(events[fallback], { type: 'fallback', reason: 'device lost' });
    assert.deepEqual(events.slice(fallback + 1).filter(event => event.type === 'row').map(event => event.index), [0, 1, 2]);
    assert.equal((await engine.read(new Blob(['second']))).backend, 'wasm');
    assert.deepEqual(calls.readers, ['webgpu', 'wasm']);
  } finally {
    await engine.close();
  }
});

test('engine reports unsupported WebGPU during initialization and falls back', async () => {
  const { deps, getReader } = fakes();
  deps.reader = async backend => {
    if (backend === 'webgpu') throw new Error('WebGPU adapter unavailable');
    return getReader(backend);
  };
  const engine = createEngine(deps, 'webgpu');
  try {
    assert.equal((await engine.read(blob)).backend, 'wasm');
  } finally {
    await engine.close();
  }
});

const url = 'https://models.example/encoder.onnx';
const signal = new AbortController().signal;
const weight = {
  file: 'encoder.onnx', bytes: 3,
  sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
};
const decoder = new TextDecoder();

function fakeStorage(initial?: string, quota = false) {
  let cached = initial === undefined ? undefined : new Response(initial);
  let deleted = 0;
  return {
    get deleted() { return deleted; },
    async open() {
      return {
        match: async () => cached?.clone(),
        async delete() { cached = undefined; deleted++; return true; },
        async put(_url: string, response: Response) {
          if (quota) throw new DOMException('Full', 'QuotaExceededError');
          cached = response.clone();
        },
      };
    },
  };
}

test('engine weight cache retries same-size corruption once and verifies cached bytes on reuse', async () => {
  const storage = fakeStorage('bad');
  const progress: number[] = [];
  let requests = 0;
  const fetchAsset: typeof fetch = async (address, options) => {
    assert.equal(address, url);
    assert.equal(options?.mode, 'cors');
    requests++;
    return new Response('abc');
  };
  const load = () => loadWeight(url, weight, signal, bytes => progress.push(bytes), storage, fetchAsset);
  assert.equal(decoder.decode(await load()), 'abc');
  assert.equal(decoder.decode(await load()), 'abc');
  assert.deepEqual(progress, [0, 3]);
  assert.equal(requests, 1);
  assert.equal(storage.deleted, 1);
});

test('engine tells the model gate whether a download is needed', async () => {
  const seen: boolean[] = [];
  for (const stored of [true, false]) {
    const engine = createEngine(fakes({ stored: async () => stored }).deps, 'webgpu');
    await engine.read(blob, { beforeModel: async (_signal, known) => { seen.push(known); } });
    await engine.close();
  }
  assert.deepEqual(seen, [true, false]);

  assert.equal(await weightsStored([url, url], fakeStorage('abc')), true);
  assert.equal(await weightsStored([url], fakeStorage()), false);
  const half = { open: async () => ({ ...await fakeStorage().open(), match: async (key: RequestInfo | URL) => key === url ? new Response('abc') : undefined }) };
  assert.equal(await weightsStored([url, `${url}2`], half), false);
  assert.equal(await weightsStored([url], { open: async () => { throw new Error('blocked'); } }), false);
});

test('engine retries an invalid download only once, and proceeds if Cache Storage is full', async () => {
  let requests = 0;
  const storage = fakeStorage(undefined, true);
  const attempts: number[] = [];
  const valid = await loadWeight(url, weight, signal, (bytes, attempt) => {
    if (!bytes) attempts.push(attempt);
  }, storage, async () => new Response(++requests === 1 ? 'ab' : 'abc'));
  assert.equal(decoder.decode(valid), 'abc');
  assert.deepEqual(attempts, [1, 2]);
  requests = 0;
  await assert.rejects(loadWeight(url, weight, signal, () => {}, storage, async () => {
    requests++;
    return new Response('abcd');
  }), /too many bytes/);
  assert.equal(requests, 2);

  requests = 0;
  await assert.rejects(loadWeight(url, weight, signal, () => {}, fakeStorage('bad'), async () => {
    requests++;
    return new Response('xyz');
  }), /incorrect SHA-256/);
  assert.equal(requests, 1);
});

test('engine joins numbered weight parts in order, checks the whole file, and caches it once', async () => {
  const storage = fakeStorage();
  const asked: string[] = [];
  const parts: Record<string, string> = { [`${url}.000`]: 'ab', [`${url}.001`]: 'c' };
  const fetchParts: typeof fetch = async address => {
    asked.push(String(address));
    const body = parts[String(address)];
    return body === undefined ? new Response(null, { status: 404 }) : new Response(body);
  };
  const load = (fetchAsset = fetchParts) =>
    loadWeight(url, weight, signal, () => {}, storage, fetchAsset, 2);
  assert.equal(decoder.decode(await load()), 'abc');
  assert.equal(decoder.decode(await load()), 'abc');
  assert.deepEqual(asked, [`${url}.000`, `${url}.001`]);

  const missing = loadWeight(url, weight, signal, () => {}, fakeStorage(),
    async address => String(address).endsWith('.000') ? new Response('ab') : new Response(null, { status: 404 }), 2);
  await assert.rejects(missing, /part 1: HTTP 404/);

  const swapped = loadWeight(url, weight, signal, () => {}, fakeStorage(),
    async address => new Response(String(address).endsWith('.000') ? 'ca' : 'b'), 2);
  await assert.rejects(swapped, /incorrect SHA-256/);
});
