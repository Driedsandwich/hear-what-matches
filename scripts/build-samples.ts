import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareCheck } from '../src/core/index.js';
import type { CheckResult, ClaimRow } from '../src/core/types.js';
import { createChartOcr } from '../src/ocr/index.js';
import { loadRaster } from './images.js';

const root = new URL('../', import.meta.url);
const chartDir = new URL('fixtures/charts/', root);
const output = process.argv[2] ?? fileURLToPath(new URL('assets/samples/charts.json', root));
const selected = ['v04', 'h02', 'm04', 'm05', 'x01'];

interface Fixture {
  id: string;
  file: string;
}

interface ReaderTable {
  id: string;
  title?: string | null;
  rows: ClaimRow[];
}

interface Sample {
  id: string;
  image: string;
  result: CheckResult;
}

const charts: Fixture[] = JSON.parse(await readFile(new URL('truth.json', chartDir), 'utf8'));
const readings: ReaderTable[] = JSON.parse(await readFile(
  new URL('fixtures/tables/deplot-int4-webgpu.charts.json', root), 'utf8',
));
const ocr = await createChartOcr({
  cacheMethod: 'none',
  langPath: fileURLToPath(new URL('node_modules/@tesseract.js-data/eng/4.0.0_best_int', root)),
});
const samples: Sample[] = [];
try {
  for (const id of selected) {
    const chart = charts.find(chart => chart.id === id);
    const table = readings.find(table => table.id === id);
    if (!chart || !table) throw new Error(`Missing chart or saved reading for ${id}`);
    const raster = await loadRaster(new URL(chart.file, chartDir));
    const words = await ocr.read(raster);
    // Same order as the page: refuse from the image alone before using the AI's reading.
    const check = prepareCheck(raster, words);
    const preflight = check({ rows: [] });
    const result = preflight.status === 'refused'
      ? preflight : check({ rows: table.rows.filter(row => typeof row.value === 'number') });
    // The AI's chart title is not checked, so the samples do not carry it.
    samples.push({ id, image: `fixtures/charts/${chart.file}`, result });
  }
} finally {
  await ocr.close();
}
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(samples, null, 2) + '\n');
