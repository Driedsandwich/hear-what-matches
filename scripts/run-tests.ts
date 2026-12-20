import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startTests } from '@vitest/runner';
import type { Task } from '@vitest/runner/types';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = new URL('../test/', import.meta.url);
const paths = (await readdir(dir)).filter(name => name.endsWith('.test.ts')).sort()
  .map(name => fileURLToPath(new URL(name, dir)));
const files = await startTests(paths, {
  config: {
    root, setupFiles: [], passWithNoTests: false, allowOnly: false,
    sequence: { seed: 0, hooks: 'stack', setupFiles: 'list' },
    maxConcurrency: 1, testTimeout: 120_000, hookTimeout: 120_000, retry: 0,
  },
  importFile: filepath => import(pathToFileURL(filepath).href),
});

let passed = 0;
let failed = 0;
function report(task: Task) {
  const state = task.result?.state;
  if (task.type === 'suite') {
    if (task.result?.errors?.length) {
      failed++;
      console.error(task.name, ...task.result.errors.map(error => error.message ?? error));
    }
    for (const child of task.tasks) report(child);
  } else if (state === 'pass') {
    passed++;
    console.log(`PASS ${task.name}`);
  } else {
    failed++;
    console.error(`${state ?? 'no result'} ${task.name}`, ...task.result?.errors?.map(error => error.message ?? error) ?? []);
  }
}
for (const file of files) report(file);
console.log(`${passed} passed, ${failed} failed (Vitest Runner)`);
if (failed || !passed || files.some(file => file.result?.state === 'fail')) process.exitCode = 1;
