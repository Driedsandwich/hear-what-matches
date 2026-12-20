import { readFile } from 'node:fs/promises';
import { decode } from '../../src/reader/decode.js';

type Run = { charts: Array<{ file: string } & Record<string, unknown>> };
const [piecesName, ...runs] = process.argv.slice(2);
if (!piecesName || !runs.length) throw new Error('Usage: tsx verify-decode.ts pieces.json run.json ...');
const pieces: string[] = JSON.parse(await readFile(piecesName, 'utf8'));
let compared = 0;
for (const run of runs) {
  const data: Run = JSON.parse(await readFile(run, 'utf8'));
  for (const chart of data.charts) {
    for (const kind of ['torch', 'onnx', 'ts']) {
      const result = chart[kind] as { tokens: number[]; table: string } | undefined;
      if (!result) continue;
      if (decode(result.tokens, pieces) !== result.table) throw new Error(`${run}:${chart.file}:${kind}`);
      compared++;
    }
  }
}
console.log(`${compared} TypeScript decodes matched the Python tokenizer`);
