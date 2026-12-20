import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { scoreFixtures } from './score.js';

const { values: { split, out } } = parseArgs({
  options: { split: { type: 'string', default: 'all' }, out: { type: 'string' } },
});
if (split !== 'odd' && split !== 'even' && split !== 'all') {
  throw new Error('--split must be odd, even, or all');
}
const output = out ? resolve(out) : fileURLToPath(new URL('../files/evaluation.json', import.meta.url));
const report = await scoreFixtures(split);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(report, null, 2) + '\n');

const ratio = (n: number, d: number) => d ? `${(100 * n / d).toFixed(1)}% (${n}/${d})` : '–';
const time = (x: { median: number } | null) => x?.median.toFixed(1) ?? '–';
console.table(Object.fromEntries(Object.entries(report.summary).map(([key, s]) => [key, {
  'A false matches': `${s.A.falseMatches}/${s.A.untrue}`,
  'B refusals': `${s.B.refused}/${s.B.total}`,
  'C correct rows': ratio(s.C.matches, s.C.total),
  'C differs': s.C.differs,
  'D omissions': `${s.D.deleted}/${s.D.deletionTrials}`,
  'D additions': `${s.D.added}/${s.D.additionTrials}`,
  'E median OCR ms': time(s.E.ocrMs),
  'E median check ms': time(s.E.checkMs),
}])));
console.table(Object.fromEntries(Object.entries(report.summary).map(([key, { A }]) => [key,
  Object.fromEntries(['-2%', '+2%', '-3%', '+3%'].map(name => {
    const count = A.counts[name];
    return [name, count ? ratio(count.valueDifferences, count.untrue) : '–'];
  })),
])));
console.log(output);
