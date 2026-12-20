// Compares a reader's emitted table with the result of checking the chart raster.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { prepareCheck } from '../src/core/index.js';
import type { ClaimRow } from '../src/core/index.js';
import { createChartOcr } from '../src/ocr/index.js';
import { loadRaster } from './images.js';

interface ReaderTable {
  id: string;
  title?: string | null;
  rows: ClaimRow[];
  unparsed?: string[];
}

type Fixture = { id: string; file: string } & (
  { in_scope: false } | { in_scope: true; points: ClaimRow[]; ticks: { value: number }[]; percentDivisor?: 1 | 100 }
);

const { positionals: [dir, tablesPath], values: { out: outPath, exact, aggregate } } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string' }, exact: { type: 'boolean' }, aggregate: { type: 'boolean' } },
});
if (!dir || !tablesPath) throw new Error('Usage: end-to-end.ts <charts dir> <tables.json> [--out file] [--exact] [--aggregate]');

const truth: Fixture[] | { charts: Fixture[] } = JSON.parse(await readFile(join(dir, 'truth.json'), 'utf8'));
const references: Record<string, object> = JSON.parse(await readFile(new URL('./v2-references.json', import.meta.url), 'utf8'));
const charts = (Array.isArray(truth) ? truth : truth.charts).map(chart => ({ ...chart, ...references[chart.id] }) as Fixture);
const reader: ReaderTable[] = JSON.parse(await readFile(tablesPath, 'utf8'));
const tables = new Map(reader.map(table => [table.id, table]));

function norm(s: string): string {
  const text = String(s).normalize('NFC').trim().toLowerCase();
  return /^-?\d+(\.\d+)?$/.test(text) ? String(Number(text)) : text;
}

const ocr = await createChartOcr({
  cacheMethod: 'none',
  langPath: fileURLToPath(new URL('../node_modules/@tesseract.js-data/eng/4.0.0_best_int', import.meta.url)),
});
const out = [];
const sum = {
  supportedCharts: 0, points: 0, confirmed: 0, readerWrong: 0, wrongCaught: 0, wrongPassed: 0,
  rightFlagged: 0, omittedPoints: 0, unparsedRows: 0, refusedInScope: 0, outOfScope: 0, outOfScopeRefused: 0,
};
try {
  for (const chart of charts) {
    const table = tables.get(chart.id);
    if (!table) continue;
    const raster = await loadRaster(join(dir, chart.file));
    const words = await ocr.read(raster);
    const result = prepareCheck(raster, words)({
      title: table.title ?? undefined, rows: table.rows.filter(row => typeof row.value === 'number'),
    });
    if (!chart.in_scope) {
      sum.outOfScope++;
      if (result.status === 'refused') sum.outOfScopeRefused++;
      out.push({ id: chart.id, status: result.status, reason: result.reason });
      continue;
    }
    if (result.status === 'refused') sum.refusedInScope++;
    sum.supportedCharts++;
    sum.unparsedRows += table.unparsed?.length ?? 0;
    sum.points += chart.points.length;
    const ticks = chart.ticks.map(tick => tick.value);
    const range = Math.max(...ticks) - Math.min(...ticks);
    const tolerance = exact ? 1e-10 : 0.01 * range;
    const byLabel = new Map(chart.points.map(point => [norm(point.label), point.value]));
    // On a percent axis 90 and 0.9 are the same claim, but one table must use one of them throughout.
    const units = chart.percentDivisor === 100 ? [1, 100] : chart.percentDivisor === 1 ? [1, 0.01] : [1];
    const isRight = (row: ClaimRow, unit: number) => {
      const real = byLabel.get(norm(row.label));
      return real !== undefined && Math.abs(row.value * unit - real) <= tolerance;
    };
    const score = (unit: number) => result.rows.filter(row => isRight(row.row, unit)).length;
    const unit = units.reduce((best, next) => score(next) > score(best) ? next : best);
    const confirmed = new Set<string>();
    const found = new Set<string>();
    const bad = [];
    for (const row of result.rows) {
      const label = norm(row.row.label);
      const real = byLabel.get(label);
      if (real !== undefined) found.add(label);
      const right = isRight(row.row, unit);
      const ok = result.status === 'ok' && row.status === 'match';
      if (right && ok) {
        confirmed.add(label);
        continue;
      }
      if (!right) {
        sum.readerWrong++;
        if (ok) sum.wrongPassed++;
        else sum.wrongCaught++;
      } else {
        sum.rightFlagged++;
      }
      bad.push({
        label: row.row.label, read: row.row.value, real, status: row.status, reason: row.reason,
        measured: row.measuredValue, errorShare: real === undefined ? null : Math.abs(row.row.value * unit - real) / range,
      });
    }
    sum.omittedPoints += byLabel.size - found.size;
    sum.confirmed += confirmed.size;
    out.push({
      id: chart.id, status: result.status, reason: result.reason, points: chart.points.length,
      confirmed: confirmed.size, missing: result.missing.map(mark => mark.category.label), bad,
    });
  }
} finally {
  await ocr.close();
}

if (!aggregate) for (const item of out) {
  if (item.reason || item.bad?.length || item.missing?.length) console.log(JSON.stringify(item));
}
console.log(sum);
if (outPath) await writeFile(outPath, JSON.stringify({
  criterion: exact ? 'normalized label and exact value (1e-10 numeric tolerance)' : 'normalized label and within 1% of tick range',
  summary: sum, ...(aggregate ? {} : { charts: out }),
}, null, 2) + '\n');
