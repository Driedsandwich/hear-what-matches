import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const decoder = await readFile(require.resolve('jpeg-js/lib/decoder.js'), 'utf8');
// Suppress the classic-script window global and expose the same decoder as ESM.
await writeFile(new URL('../dist/engine/jpeg-decoder.js', import.meta.url),
  `const module = { exports: {} };\n${decoder}\nexport { decode };\n`);
