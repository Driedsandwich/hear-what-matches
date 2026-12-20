import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import { loadRaster } from '../../src/reader/node-image.js';
import { preprocess } from '../../src/reader/preprocess.js';

const [directory, output, ...inputs] = process.argv.slice(2);
const hasLimit = inputs[0] === '--max-patches';
const maxPatches = hasLimit ? Number(inputs[1]) : 2048;
const fixtures = hasLimit ? inputs.slice(2) : inputs;
if (!directory || !output || !fixtures.length) {
  throw new Error('Usage: tsx scripts/deplot/ts-patches.ts charts output [--max-patches N] file1.png ...');
}
const bitmap = await readFile(new URL('../../src/reader/assets/prompt.raw', import.meta.url));
await mkdir(output, { recursive: true });
for (const filename of fixtures) {
  const raster = await loadRaster(join(directory, filename));
  const { values } = preprocess(raster, bitmap, maxPatches);
  await writeFile(join(output, parse(filename).name + '.f32'), new Uint8Array(values.buffer));
}
