import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from '@vitest/runner';
import { parseTable } from '../src/reader/table.js';
import type { ReaderTable } from '../src/reader/table.js';

type Saved = ReaderTable & { id: string; raw: string };

// The saved rows were parsed by tools/deplot/read.py, which is what the scored runs used.
test('parses every saved reading into the rows that were scored', async () => {
  let count = 0;
  const dir = new URL('../fixtures/tables/', import.meta.url);
  for (const name of (await readdir(dir)).filter(name => /^deplot-int4-webgpu\.[\w-]+\.json$/u.test(name))) {
    for (const { id, raw, title, header, rows, unparsed } of JSON.parse(await readFile(new URL(name, dir), 'utf8')) as Saved[]) {
      assert.deepEqual(parseTable(raw), { title, header, rows, unparsed }, `${name} ${id}`);
      count++;
    }
  }
  assert.ok(count >= 145, `only ${count} saved readings`);
});

test('keeps a line that is not one name and one number out of the rows', () => {
  const table = parseTable('TITLE | T <0x0A> Name | Share <0x0A> A | 90% <0x0A> B | 1,200 <0x0A> C | −3.5 <0x0A> D | about 4 <0x0A> E | 1 | 2');
  assert.deepEqual(table.rows, [{ label: 'A', value: 0.9 }, { label: 'B', value: 1200 }, { label: 'C', value: -3.5 }]);
  assert.deepEqual(table.unparsed, ['D | about 4', 'E | 1 | 2']);
});
