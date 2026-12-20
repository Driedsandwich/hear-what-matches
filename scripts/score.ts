import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { check, MATCH_FRACTION, prepareCheck } from '../src/core/index.js';
import type { CheckedRow, ClaimRow, Point, RefusalReason } from '../src/core/index.js';
import { createChartOcr } from '../src/ocr/index.js';
import { loadRaster } from './images.js';

export type Split = 'odd' | 'even' | 'all';

interface TruthPoint extends ClaimRow {
  px: [number, number];
}

interface SupportedFixture {
  id: string;
  file: string;
  in_scope: true;
  kind: string;
  title: string;
  ticks: { value: number; px: number }[];
  points: TruthPoint[];
}

interface UnsupportedFixture {
  id: string;
  file: string;
  in_scope: false;
  why: string;
}

type Fixture = SupportedFixture | UnsupportedFixture;

interface Trial {
  name: string;
  rows: ClaimRow[];
  changed: number[];
}

interface FalseMatch {
  trial: string;
  index: number;
  original: ClaimRow;
  checked: CheckedRow;
}

interface Counts {
  /** Touched rows whose label and value no longer agree with the chart. */
  untrue: number;
  /** Untrue rows that were accepted. This must stay at zero. */
  falseMatches: number;
  /** Touched rows that still state a true pair, for example after whole rows change places. */
  stillTrue: number;
  stillTrueAccepted: number;
  valueDifferences: number;
}

interface OmissionIssue {
  label: string;
  missingLabels: (string | null)[];
  reason?: RefusalReason;
}

interface Evaluation {
  id: string;
  file: string;
  split: Exclude<Split, 'all'>;
  supported: boolean;
  refused: boolean;
  reason?: RefusalReason;
  expectedUnsupported?: string;
  ocrMs: number;
  checkMs: number;
  correct: (CheckedRow & { truePoint: Point })[];
  corruption: Record<string, Counts>;
  falseMatches: FalseMatch[];
  deletion: { trials: number; passed: number; failures: OmissionIssue[] };
  addition: { passed: boolean; row: CheckedRow } | null;
  /** Correct rows confirmed when a horizontal chart is listed bottom to top. */
  bottomUpMatches?: number;
}

function replace(rows: ClaimRow[], index: number, row: ClaimRow): ClaimRow[] {
  return rows.map((original, i) => i === index ? row : original);
}

function* corruptions(rows: ClaimRow[], span: number): Generator<Trial> {
  const indices = rows.map((_, i) => i);
  for (const amount of [2, 3, 5, 10]) {
    for (const sign of [-1, 1]) {
      for (const i of indices) {
        const row = { ...rows[i], value: rows[i].value + sign * span * amount / 100 };
        yield { name: sign > 0 ? `+${amount}%` : `-${amount}%`, rows: replace(rows, i, row), changed: [i] };
      }
    }
  }
  for (const i of indices) for (let j = i + 1; j < rows.length; j++) {
    const exchanged = replace(replace(rows, i, { ...rows[i], label: rows[j].label }),
      j, { ...rows[j], label: rows[i].label });
    const changed = [i, j].filter(k => exchanged[k].label !== rows[k].label);
    if (changed.length) yield { name: 'swap-labels', rows: exchanged, changed };
  }
  const scaled = rows.map(r => ({ ...r, value: r.value * 10 }));
  yield { name: 'scale-10x', rows: scaled, changed: indices.filter(i => scaled[i].value !== rows[i].value) };
  for (const step of [-1, 1]) {
    const rotated = indices.map(i => rows[(i + rows.length + step) % rows.length]);
    const shiftedValues = rows.map((r, i) => ({ ...r, value: rotated[i].value }));
    yield {
      name: 'shift-values', rows: shiftedValues,
      changed: indices.filter(i => shiftedValues[i].value !== rows[i].value),
    };
    yield { name: 'shift-rows', rows: rotated, changed: indices.filter(i => rotated[i] !== rows[i]) };
  }
}

export async function scoreFixtures(split: Split = 'all') {
  const dir = new URL('../fixtures/charts/', import.meta.url);
  const fixtures: Fixture[] = JSON.parse(await readFile(new URL('truth.json', dir), 'utf8'));
  const ocrStart = performance.now();
  const worker = await createChartOcr({
    cacheMethod: 'none',
    langPath: fileURLToPath(new URL('../node_modules/@tesseract.js-data/eng/4.0.0_best_int', import.meta.url)),
  });
  const workerStartupMs = performance.now() - ocrStart;
  const charts: Evaluation[] = [];
  try {
    for (const fixture of fixtures) {
      const parity = Number(fixture.id.at(-1)) % 2 ? 'odd' : 'even';
      if (split !== 'all' && split !== parity) continue;
      const raster = await loadRaster(new URL(fixture.file, dir));
      const ocrStart = performance.now();
      const words = await worker.read(raster);
      const ocrMs = performance.now() - ocrStart;
      const rows = fixture.in_scope ? fixture.points.map(({ label, value }) => ({ label, value })) : [
        { label: 'A', value: 5 }, { label: 'B', value: 12 }, { label: 'C', value: 30 },
      ];
      const claim = { rows, title: fixture.in_scope ? fixture.title : undefined };
      const start = performance.now();
      const initial = check(raster, words, claim);
      const checkMs = performance.now() - start;
      const entry: Evaluation = {
        id: fixture.id, file: fixture.file, split: parity, supported: fixture.in_scope,
        refused: initial.status === 'refused', reason: initial.reason, ocrMs, checkMs,
        correct: [], corruption: {}, falseMatches: [],
        deletion: { trials: 0, passed: 0, failures: [] }, addition: null,
      };
      charts.push(entry);
      if (!fixture.in_scope) {
        entry.expectedUnsupported = fixture.why;
        entry.falseMatches = initial.rows.filter(r => r.status === 'match').map(checked => ({
          trial: 'unsupported', index: checked.index, original: checked.row, checked,
        }));
        continue;
      }
      entry.correct = initial.rows.map((row, i) => ({
        ...row, truePoint: { x: fixture.points[i].px[0], y: fixture.points[i].px[1] },
      }));

      const compare = prepareCheck(raster, words);
      const values = fixture.ticks.map(tick => tick.value);
      // Readers list horizontal bars top to bottom or bottom to top, so both orders are attacked.
      const orders = fixture.kind === 'hbar' ? [['', rows], ['bottom-up ', [...rows].reverse()]] as const : [['', rows]] as const;
      for (const [prefix, base] of orders) {
        if (prefix) {
          const plain = compare({ ...claim, rows: base });
          entry.bottomUpMatches = plain.rows.filter((r, i) => r.status === 'match' && r.index === i).length;
        }
        for (const trial of corruptions(base, Math.max(...values) - Math.min(...values))) {
          const result = compare({ ...claim, rows: trial.rows });
          const counts = entry.corruption[prefix + trial.name] ??= { untrue: 0, falseMatches: 0, stillTrue: 0, stillTrueAccepted: 0, valueDifferences: 0 };
          for (const i of trial.changed) {
            const { label, value } = trial.rows[i];
            const accepted = result.rows[i].status === 'match';
            if (rows.some(r => r.label === label && r.value === value)) {
              counts.stillTrue++;
              if (accepted) counts.stillTrueAccepted++;
              continue;
            }
            counts.untrue++;
            if (result.rows[i].status === 'differs') counts.valueDifferences++;
            if (!accepted) continue;
            counts.falseMatches++;
            entry.falseMatches.push({ trial: prefix + trial.name, index: i, original: base[i], checked: result.rows[i] });
          }
        }
      }
      for (const [i, row] of rows.entries()) {
        entry.deletion.trials++;
        const result = compare({ ...claim, rows: rows.filter((_, j) => i !== j) });
        const missingLabels = result.missing.map(m => m.category.label);
        if (missingLabels.length === 1 && missingLabels[0]?.toLowerCase() === row.label.toLowerCase()) {
          entry.deletion.passed++;
        } else {
          entry.deletion.failures.push({ label: row.label, missingLabels, reason: result.reason });
        }
      }
      const insertion = Math.floor(rows.length / 2);
      // The spurious value is deliberately a real value from the chart.
      const extra = { label: '[extra category]', value: rows[insertion].value };
      const added = compare({ ...claim, rows: [...rows.slice(0, insertion), extra, ...rows.slice(insertion)] });
      entry.addition = { row: added.rows[insertion], passed: added.rows[insertion].status !== 'match' };
    }
  } finally {
    await worker.close();
  }
  return {
    node: process.version, platform: process.platform, architecture: process.arch,
    ocrModel: '@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
    ocrCore: 'tesseract.js-core@6.1.2 (vendored BMP/LSTM build)', matchFraction: MATCH_FRACTION,
    workerStartupMs, charts,
    summary: Object.fromEntries((['odd', 'even', 'all'] as const).map(parity =>
      [parity, summarize(charts.filter(c => parity === 'all' || c.split === parity))])),
  };
}

function timeStats(times: number[]) {
  const sorted = [...times].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (!sorted.length) return null;
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { min: sorted[0], median, max: sorted[sorted.length - 1] };
}

function summarize(charts: Evaluation[]) {
  const supported = charts.filter(c => c.supported);
  const unsupported = charts.filter(c => !c.supported);
  const correct = supported.flatMap(c => c.correct);
  const counts: Record<string, Counts> = {};
  for (const chart of supported) for (const [name, count] of Object.entries(chart.corruption)) {
    const total = counts[name] ??= { untrue: 0, falseMatches: 0, stillTrue: 0, stillTrueAccepted: 0, valueDifferences: 0 };
    total.untrue += count.untrue;
    total.stillTrue += count.stillTrue;
    total.stillTrueAccepted += count.stillTrueAccepted;
    total.falseMatches += count.falseMatches;
    total.valueDifferences += count.valueDifferences;
  }
  const major = Object.entries(counts).filter(([name]) => !/[23]%$/.test(name)).map(([, count]) => count);
  return {
    A: {
      falseMatches: major.reduce((sum, count) => sum + count.falseMatches, 0),
      untrue: major.reduce((sum, count) => sum + count.untrue, 0), counts,
    },
    B: { refused: unsupported.filter(c => c.refused && !c.falseMatches.length).length, total: unsupported.length },
    C: {
      matches: correct.filter(r => r.status === 'match').length, total: correct.length,
      differs: correct.filter(r => r.status === 'differs').length,
      labelDiffers: correct.filter(r => r.status === 'label-differs').length,
      unreadable: correct.filter(r => r.status === 'unreadable').length,
    },
    D: {
      deleted: supported.reduce((sum, c) => sum + c.deletion.passed, 0),
      deletionTrials: supported.reduce((sum, c) => sum + c.deletion.trials, 0),
      added: supported.filter(c => c.addition?.passed).length, additionTrials: supported.length,
    },
    E: {
      ocrMs: timeStats(charts.map(c => c.ocrMs)),
      checkMs: timeStats(charts.map(c => c.checkMs)),
    },
  };
}
