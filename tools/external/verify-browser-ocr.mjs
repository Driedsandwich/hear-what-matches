import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createChartOcr } from '../../dist/ocr/index.js';
import { check } from '../../dist/core/index.js';
import { loadRaster } from '../../scripts/images.ts';

const root = new URL('../../', import.meta.url);
const langPath = '/node_modules/@tesseract.js-data/eng/4.0.0_best_int';
const workerPath = '/node_modules/tesseract.js/dist/worker.min.js';
const wasmPath = '/vendor/tesseract-core/tesseract-core-lstm.wasm';
const types = { js: 'text/javascript', wasm: 'application/wasm' };
const script = `
  <script type="importmap">{"imports":{"tesseract.js":"/node_modules/tesseract.js/dist/tesseract.esm.min.js"}}</script>
  <script type="module">
    import { createChartOcr } from '/dist/ocr/index.js';
    import { check } from '/dist/core/index.js';
    window.openOcr = options => createChartOcr(options);
    window.check = check;
  </script>`;
let wasmRequests = 0;
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/') {
    res.setHeader('Content-Type', 'text/html');
    res.end(script);
    return;
  }
  if (!/^\/(dist|vendor|node_modules)\//.test(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(path.slice(1), root));
    if (path === wasmPath) wasmRequests++;
    res.setHeader('Content-Type', types[path.split('.').at(-1)] ?? 'application/octet-stream');
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
let browser;
let ocr;
try {
  browser = await chromium.launch({
    ...(process.env.FIXTURE_CHROMIUM ? { executablePath: process.env.FIXTURE_CHROMIUM } : {}),
  });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => typeof window.openOcr === 'function');
  await page.evaluate(async options => { window.ocr = await window.openOcr(options); },
    { workerPath, langPath, cacheMethod: 'none' });
  ocr = await createChartOcr({ langPath: fileURLToPath(new URL(langPath.slice(1), root)), cacheMethod: 'none' });
  let total = 0;
  let accepted = 0;
  for (const [group, ids] of [
    ['charts', ['v01', 'h01', 'l01']],
    ['external', ['chartjs-hbar-03', 'echarts-vbar-01', 'plotly-hbar-03', 'vega-line-03']],
  ]) {
    const dir = new URL(`fixtures/${group}/`, root);
    const truth = JSON.parse(await readFile(new URL('truth.json', dir)));
    for (const id of ids) {
      const chart = truth.find(c => c.id === id && c.split !== 'held-out');
      const { width, height, data } = await loadRaster(new URL(chart.file, dir));
      const raster = { width, height, data };
      const claim = { title: chart.title, rows: chart.points.map(({ label, value }) => ({ label, value })) };
      const words = await ocr.read(raster);
      const result = check(raster, words, claim);
      const browserResult = await page.evaluate(async ({ width, height, data, claim }) => {
        const raster = { width, height, data: Uint8ClampedArray.from(atob(data), c => c.charCodeAt(0)) };
        const words = await window.ocr.read(raster);
        return { words, result: window.check(raster, words, claim) };
      }, { width, height, data: Buffer.from(data).toString('base64'), claim });
      assert.deepEqual(browserResult.words, words, id);
      assert.deepEqual(browserResult.result, result, id);
      total++;
      accepted += result.rows.filter(row => row.status === 'match').length;
    }
  }
  assert.equal(wasmRequests, 1);
  assert.ok(accepted > 0);
  await page.evaluate(() => window.ocr.close());
  console.log(JSON.stringify({ node: process.version, chromium: browser.version(), charts: total,
    separateBrowserWasmRequests: wasmRequests, identicalOcrWordsAndResults: total, acceptedRows: accepted }, null, 2));
} finally {
  await ocr?.close();
  await browser?.close();
  server.close();
}
