import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { toChartView } from '../src/app/model.js';
import type { CheckResult } from '../src/core/types.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = join(root, 'dist-site');
const pieces = 'assets/reader/pieces.json';
const sampleLabels: Record<string, { title: string; valueAxisTitle?: string }> = {
  m05: { title: 'Profit and loss by quarter', valueAxisTitle: 'Million' },
  v04: { title: 'Share of trips by mode', valueAxisTitle: 'Share of trips' },
  h02: { title: 'Plastic found on the beach', valueAxisTitle: 'Pieces' },
  m04: { title: 'Reservoir level', valueAxisTitle: 'Percent full' },
  x01: { title: 'Cost per unit (log scale)' },
};

async function copy(source: string, destination = source) {
  const path = join(site, destination);
  await mkdir(dirname(path), { recursive: true });
  await copyFile(resolve(root, source), path);
}

async function main() {
  try {
    await readFile(join(root, pieces));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    throw new Error(`Missing ${pieces}. Place the provided reader vocabulary there before running build:site.`);
  }

  await rm(site, { recursive: true, force: true });
  await mkdir(join(site, 'app'), { recursive: true });
  const samples = JSON.parse(await readFile(join(root, 'assets/samples/charts.json'), 'utf8')) as
    { id: string; image: string; result: CheckResult }[];
  const manifest = await Promise.all(samples.map(async ({ id, image, result }) => {
    if (!Object.hasOwn(sampleLabels, id)) throw new Error(`A sample title is required for ${id}`);
    const labels = sampleLabels[id];
    const target = `assets/samples/${id}.png`;
    await copy(image, target);
    return { id, ...labels, image: `../${target}`, ...toChartView(result, labels.title) };
  }));

  const ocrLicenses = await readdir(join(root, 'vendor/tesseract-core/licenses'));
  await Promise.all([
    writeFile(join(site, 'app/samples.json'), JSON.stringify(manifest)),
    copy('index.html'),
    copy('icon.svg'),
    copy('share.png'),
    copy('src/app/fonts/OFL.txt', 'app/fonts/OFL.txt'),
    copy('assets/reader/prompt.raw', 'assets/prompt.raw'),
    copy(pieces, 'assets/pieces.json'),
    copy('node_modules/tesseract.js/dist/worker.min.js', 'tess/worker.min.js'),
    copy('node_modules/tesseract.js/LICENSE.md', 'tess/LICENSE.md'),
    copy('vendor/tesseract-core/tesseract-core-lstm.wasm.js', 'tess/tesseract-core-lstm.wasm.js'),
    copy('vendor/tesseract-core/tesseract-core-lstm.wasm', 'tess/tesseract-core-lstm.wasm'),
    copy('vendor/tesseract-core/LICENSE', 'tess/core-LICENSE.txt'),
    ...ocrLicenses.map(file => copy(`vendor/tesseract-core/licenses/${file}`, `tess/licenses/${file}`)),
    copy('node_modules/jpeg-js/LICENSE', 'app/licenses/jpeg-js-LICENSE.txt'),
    copy('src/app/licenses/onnxruntime-LICENSE.txt', 'ort/LICENSE.txt'),
    copy('src/app/licenses/onnxruntime-ThirdPartyNotices.txt', 'ort/ThirdPartyNotices.txt'),
    copy('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'tess/lang/eng.traineddata.gz'),
    ...[
      'ort.min.mjs', 'ort.webgpu.min.mjs',
      'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm',
      'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm',
      'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm',
    ].map(file => copy(`node_modules/onnxruntime-web/dist/${file}`, `ort/${file}`)),
    build({
      absWorkingDir: root,
      entryPoints: {
        index: 'src/app/index.ts',
        engine: 'src/engine/index.ts',
        'reader-worker': 'src/engine/reader-worker.ts',
        app: 'src/app/app.css',
      },
      outdir: join(site, 'app'),
      assetNames: 'fonts/[name]',
      loader: { '.ttf': 'file' },
      bundle: true,
      platform: 'browser',
      format: 'esm',
      target: 'es2022',
      logLevel: 'warning',
    }),
  ]);
  console.log('Built dist-site/ (model weights are configured separately).');
}

await main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
