import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { scoreExternal } from './score.js';

const { values: { split, out, dir: folder } } = parseArgs({
  options: { split: { type: 'string' }, out: { type: 'string' }, dir: { type: 'string' } },
});
if (!out || (split !== 'dev' && split !== 'held-out' && split !== 'hidden' && split !== 'both') || (split === 'hidden' && !folder)) {
  throw new Error('Usage: tsx scripts/evaluate-external.ts --split dev|held-out|both --out file, or --split hidden --dir folder --out file');
}
const dir = folder ? pathToFileURL(resolve(folder) + '/') : new URL('../fixtures/external/', import.meta.url);
const splits: readonly ('dev' | 'held-out' | 'hidden')[] = split === 'both' ? ['dev', 'held-out'] as const : [split];
const reports = [];
for (const name of splits) {
  const { charts, ...aggregate } = await scoreExternal(name, dir);
  if (charts) await writeFile(out.replace(/(?:\.json)?$/, '.dev-details.json'),
    JSON.stringify(charts, null, 2) + '\n');
  reports.push([name, aggregate]);
  console.table(Object.fromEntries(Object.entries(aggregate.summary).map(([tool, score]) => [tool, {
    A: `${score.A.falseMatches}/${score.A.untrue}`,
    'A incl. 2/3%': `${score.A.allFalseMatches}/${score.A.allUntrue}`,
    'A on accepted charts': `${score.A.onAcceptedCharts.falseMatches}/${score.A.onAcceptedCharts.untrue} (${score.A.onAcceptedCharts.charts} charts)`,
    B: `${score.B.refused}/${score.B.total}`,
    C: `${score.C.matches}/${score.C.total}`,
    'Refused supported': `${score.C.refusedCharts}/${score.C.supportedCharts}`,
  }])));
}
const truth = new URL('truth.json', dir);
const fixtureCount = JSON.parse(await readFile(truth, 'utf8')).length;
await writeFile(out, JSON.stringify({ fixtureCount, splits: Object.fromEntries(reports) }, null, 2) + '\n');
