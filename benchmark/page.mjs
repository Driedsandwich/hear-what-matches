import { createChartEngine } from '/js/engine/index.js';
import { charts, refusals, imagePath } from './cases.mjs';

const params = new URLSearchParams(location.search);
const backend = params.get('backend') === 'wasm' ? 'wasm' : 'auto';
const threads = Number(params.get('threads') ?? 4);
let engine;

async function read(fixture) {
  const response = await fetch(imagePath(fixture));
  if (!response.ok) throw new Error(`Image request failed: ${response.status}`);
  const blob = await response.blob();
  engine ??= createChartEngine({ backend, threads });
  const start = performance.now();
  const downloads = new Map();
  const fallbacks = [];
  const streamedRows = [];
  let firstRowMs = null;
  const result = await engine.read(blob, {
    onEvent(event) {
      if (event.type === 'download') downloads.set(`${event.file}/${event.attempt}`, event);
      if (event.type === 'fallback') {
        fallbacks.push(event.reason);
        streamedRows.length = 0;
        firstRowMs = null;
      }
      if (event.type === 'row') {
        firstRowMs ??= performance.now() - start;
        streamedRows.push(event.row);
      }
    },
  });
  return {
    ...fixture, firstRowMs, totalMs: performance.now() - start, result,
    streamedRows, downloads: [...downloads.values()], fallbacks,
  };
}

async function close() {
  await engine?.close();
  engine = undefined;
}

window.engineBench = { read, close, cancel: () => engine?.cancel() };

if (params.get('run') === '1') {
  const output = document.querySelector('#output');
  output.textContent += `\nRequested backend: ${backend}. Cross-origin isolated: ${crossOriginIsolated}.\n`;
  try {
    for (const group of [refusals, charts]) {
      for (const fixture of group) {
        output.textContent += `\nRunning ${fixture.id}…`;
        const { result, firstRowMs, totalMs, downloads, fallbacks } = await read(fixture);
        output.textContent += firstRowMs === null ? '' : `\nFirst row: ${firstRowMs.toFixed(1)} ms`;
        output.textContent += `\nTotal: ${totalMs.toFixed(1)} ms. Backend: ${result.backend ?? 'none'}. `;
        output.textContent += result.status === 'refused'
          ? `Refused (${result.check.reason}).\n`
          : `${result.table.rows.length} rows. Threads: ${result.threads}.\n`;
        if (fallbacks.length) output.textContent += `WASM fallback: ${fallbacks.join(', ')}\n`;
        for (const download of downloads) {
          output.textContent += `Downloaded ${download.file}: ${download.received}/${download.total} bytes\n`;
        }
      }
      await close();
    }
  } catch (error) {
    output.textContent += `\nError: ${error.message}\n`;
  } finally {
    await close();
  }
}
