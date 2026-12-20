// Linux Chromium evidence. Run with Node 22 after building and installing tools/external.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { chromium } from '../tools/external/node_modules/playwright-core/index.mjs';
import { prepareCheck } from '../src/core/index.ts';
import { createChartOcr } from '../src/ocr/index.ts';
import { parseTable } from '../src/reader/table.ts';
import { loadRaster } from './images.ts';
import { charts, refusals } from '../benchmark/cases.mjs';
import { serve } from './serve-engine.mjs';

const root = new URL('../', import.meta.url);
const modelRequest = path => path.endsWith('.onnx');
const requests = [];
const { server, url } = await serve({ port: 0, models: process.env.ENGINE_MODELS, onRequest: path => requests.push(path) });
const browser = await chromium.launch({
  executablePath: process.env.FIXTURE_CHROMIUM || undefined,
  args: ['--disable-gpu', '--disable-background-networking'],
}).catch(error => {
  server.close();
  throw error;
});

async function rendererPid(page) {
  const cdp = await browser.newBrowserCDPSession();
  const entries = [];
  cdp.on('Tracing.dataCollected', ({ value }) => entries.push(...value));
  await cdp.send('Tracing.start', { categories: 'blink.user_timing', transferMode: 'ReportEvents' });
  await page.evaluate(() => performance.mark('chart-engine-renderer'));
  const complete = once(cdp, 'Tracing.tracingComplete');
  await cdp.send('Tracing.end');
  await complete;
  await cdp.detach();
  const entry = entries.find(entry => entry.name === 'chart-engine-renderer');
  assert.ok(entry?.pid, 'Chromium did not identify the page renderer');
  return entry.pid;
}

async function measured(page, fixture, pid) {
  let peakRssKiB = 0;
  let samples = 0;
  async function sample() {
    const status = await readFile(`/proc/${pid}/status`, 'utf8');
    const rss = Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1]);
    assert.ok(rss > 0, 'Missing renderer RSS');
    peakRssKiB = Math.max(peakRssKiB, rss);
    samples++;
  }

  // Keep the sampler in Node so the page never waits for a memory query.
  let running = true;
  const sampling = (async () => {
    do {
      await sample();
      await new Promise(resolve => setTimeout(resolve, 50));
    } while (running);
  })();
  const start = requests.length;
  try {
    const result = await page.evaluate(f => window.engineBench.read(f), fixture);
    const modelRequests = requests.slice(start).filter(modelRequest).map(path => basename(path));
    return { ...result, peakRssKiB, samples, modelRequests };
  } finally {
    running = false;
    await sampling;
  }
}

async function browserRun(fixtures, repeat = false) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const external = [];
  await context.route('**/*', route => {
    if (route.request().url().startsWith(url)) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => console.error(error));
  page.on('console', message => {
    if (message.type() === 'error') console.error(message.text());
  });
  try {
    await page.goto(`${url}?backend=wasm`);
    await page.waitForFunction(() => Boolean(window.engineBench));
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    const pid = await rendererPid(page);
    const results = [];
    for (const fixture of fixtures) {
      const result = await measured(page, fixture, pid);
      results.push(result);
      console.log(fixture.id, result.result.status, result.result.backend, result.totalMs.toFixed(0), result.peakRssKiB);
    }
    await page.evaluate(() => window.engineBench.close());
    let cacheReload;
    if (repeat) {
      await page.reload();
      await page.waitForFunction(() => Boolean(window.engineBench));
      cacheReload = await measured(page, fixtures[0], await rendererPid(page));
      console.log('Cache reload', cacheReload.modelRequests, cacheReload.totalMs.toFixed(0));
      await page.evaluate(() => window.engineBench.close());
    }
    assert.deepEqual(external, []);
    return { results, cacheReload, external };
  } finally {
    await context.close();
  }
}

function compare(check, node) {
  const count = Math.max(check.rows.length, node.rows.length);
  const rows = Array.from({ length: count }, (_, index) => isDeepStrictEqual(check.rows[index], node.rows[index]));
  return {
    status: check.status === node.status && check.reason === node.reason,
    rows,
    axes: isDeepStrictEqual(check.axes, node.axes),
    missing: isDeepStrictEqual(check.missing, node.missing),
    all: isDeepStrictEqual(check, node),
  };
}

const browserVersion = browser.version();
let browserResults;
try {
  const refusalRun = await browserRun(refusals);
  const chartRun = await browserRun(charts, true);
  browserResults = { refusalRun, chartRun, paths: [...new Set(requests)].sort() };
} finally {
  await browser.close();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

const { refusalRun, chartRun, paths } = browserResults;
const ocr = await createChartOcr({
  cacheMethod: 'none',
  langPath: fileURLToPath(new URL('node_modules/@tesseract.js-data/eng/4.0.0_best_int', root)),
});
const saved = new Map();
for (const group of ['charts', 'external']) {
  const tables = JSON.parse(await readFile(new URL(`fixtures/tables/deplot-int4-webgpu.${group}.json`, root), 'utf8'));
  for (const table of tables) saved.set(`${group}/${table.id}`, table);
}

const evidence = [];
try {
  for (const item of [...refusalRun.results, ...chartRun.results]) {
    const { group, id, file, result } = item;
    const raster = await loadRaster(new URL(`fixtures/${group}/${file}`, root));
    const check = prepareCheck(raster, await ocr.read(raster));
    const original = saved.get(`${group}/${id}`);
    assert.ok(original, 'Saved WebGPU table missing');
    // Same claim conversion as scripts/end-to-end.ts.
    const webgpuCheck = check({ title: original.title ?? undefined, rows: original.rows.filter(row => typeof row.value === 'number') });
    const table = result.status === 'ok' ? parseTable(result.rawTable) : null;
    if (table) assert.deepEqual(result.table, table, `${id}: browser and Node parsed different rows`);
    const node = table ? check({ title: table.title ?? undefined, rows: table.rows }) : check({ rows: [] });
    const { title, header, rows, unparsed } = original;
    evidence.push({
      ...item,
      rawSameAsWebgpu: table ? original.raw === result.rawTable : null,
      tableSameAsWebgpu: table ? isDeepStrictEqual({ title, header, rows, unparsed }, table) : null,
      webgpuTable: { title, header, rows, unparsed },
      nodeWithWebgpu: webgpuCheck,
      nodeWithBrowserInput: node,
      againstWebgpu: compare(result.check, webgpuCheck),
      againstSameInput: compare(result.check, node),
    });
  }
} finally {
  await ocr.close();
}

const report = {
  node: process.version, chromium: browserVersion, platform: process.platform, arch: process.arch,
  isolation: true, requestedBackend: 'wasm', threads: 4, rssSampleIntervalMs: 50,
  paths, external: [...refusalRun.external, ...chartRun.external], evidence, cacheReload: chartRun.cacheReload,
};
const output = JSON.stringify(report, null, 2) + '\n';
if (process.argv[2]) await writeFile(process.argv[2], output);
else console.log(output);

assert.ok(evidence.every(item => item.againstSameInput.all), 'Browser and Node results differed');
assert.ok(evidence.every(item => item.kind === 'refusal' ? item.result.status === 'refused' : item.result.backend === 'wasm'));
assert.ok(evidence.every(item => isDeepStrictEqual(item.streamedRows, item.result.table?.rows ?? [])));
assert.ok(refusalRun.results.every(item => item.modelRequests.length === 0));
assert.deepEqual(chartRun.results[0].modelRequests, ['encoder.onnx', 'decoder.onnx']);
assert.ok(chartRun.results.slice(1).every(item => item.modelRequests.length === 0));
assert.deepEqual(chartRun.cacheReload.modelRequests, []);
assert.deepEqual(chartRun.cacheReload.result, chartRun.results[0].result);
