// Runs a reader's real tables through the checker and compares the result with the ground truth.
// The truth file is used only here, for scoring. usage: tsx scripts/end-to-end.ts <charts dir> <tables.json> [--out file]
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { prepareCheck } from '../src/core/index.js';
import { createChartOcr } from '../src/ocr/index.js';
import { loadRaster } from './images.js';

const [dir, tablesPath, flag, outPath] = process.argv.slice(2);
const truth = JSON.parse(await readFile(join(dir, 'truth.json'), 'utf8'));
const charts: any[] = Array.isArray(truth) ? truth : truth.charts;
const tables = new Map<string, any>(JSON.parse(await readFile(tablesPath, 'utf8')).map((t: any) => [t.id, t]));
const norm = (s: string) => { const t = String(s).normalize('NFC').trim().toLowerCase(); return /^-?\d+(\.\d+)?$/.test(t) ? String(Number(t)) : t; };
const ocr = await createChartOcr();
const out: any[] = [];
const sum = { points: 0, confirmed: 0, readerWrong: 0, wrongCaught: 0, wrongPassed: 0, rightFlagged: 0, refusedInScope: 0, outOfScope: 0, outOfScopeRefused: 0 };
for (const chart of charts) {
  const table = tables.get(chart.id);
  if (!table) { console.log('no table for', chart.id); continue; }
  const raster = await loadRaster(join(dir, chart.file));
  const words = await ocr.read(raster);
  const result = prepareCheck(raster, words)({ title: table.title ?? undefined, rows: table.rows.filter((r: any) => typeof r.value === 'number') });
  if (!chart.in_scope) {
    sum.outOfScope++; if (result.status === 'refused') sum.outOfScopeRefused++;
    out.push({ id: chart.id, status: result.status, reason: result.reason }); continue;
  }
  if (result.status === 'refused') sum.refusedInScope++;
  const ticks = chart.ticks.map((t: any) => t.value); const range = Math.max(...ticks) - Math.min(...ticks);
  const byLabel = new Map<string, number>(chart.points.map((p: any) => [norm(p.label), p.value]));
  sum.points += chart.points.length;
  const confirmed = new Set<string>(); const bad: any[] = [];
  for (const row of result.rows) {
    const real = byLabel.get(norm(row.row.label));
    const right = real !== undefined && Math.abs(row.row.value - real) <= 0.01 * range;
    const ok = result.status === 'ok' && row.status === 'match';
    if (right && ok) confirmed.add(norm(row.row.label));
    if (!right) { sum.readerWrong++; ok ? sum.wrongPassed++ : sum.wrongCaught++; bad.push({ label: row.row.label, read: row.row.value, real, status: row.status, measured: row.measuredValue, errorShare: real === undefined ? null : Math.abs(row.row.value - real) / range }); }
    else if (!ok) { sum.rightFlagged++; bad.push({ label: row.row.label, read: row.row.value, real, status: row.status, reason: row.reason, measured: row.measuredValue }); }
  }
  sum.confirmed += confirmed.size;
  out.push({ id: chart.id, status: result.status, reason: result.reason, points: chart.points.length, confirmed: confirmed.size, missing: result.missing.map(m => m.category.label), bad });
}
await ocr.close();
for (const r of out) if (r.reason || r.bad?.length || r.missing?.length) console.log(JSON.stringify(r));
console.log(sum);
if (flag === '--out' && outPath) await writeFile(outPath, JSON.stringify({ summary: sum, charts: out }, null, 2) + '\n');
