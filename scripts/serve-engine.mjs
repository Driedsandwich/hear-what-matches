import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { access, copyFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { charts, refusals, imagePath } from '../benchmark/cases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const host = '127.0.0.1';
const ortFiles = [
  'ort.min.mjs', 'ort.webgpu.min.mjs',
  'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm',
  'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm',
];
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.wasm': 'application/wasm', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg',
};

export async function serve({ models, pieces, port = 8098, isolation = true, onRequest } = {}) {
  const modelDir = resolve(models ?? `${process.env.HOME}/codexq/out/x2052-weights2-1221.files/models/int4`);
  const vocabulary = resolve(root, 'assets/reader/pieces.json');
  if (!pieces) await access(vocabulary).catch(() => copyFile(resolve(dirname(modelDir), 'pieces.json'), vocabulary));
  const files = new Map([
    ['/', resolve(root, 'benchmark/index.html')],
    ['/bench/page.mjs', resolve(root, 'benchmark/page.mjs')],
    ['/bench/cases.mjs', resolve(root, 'benchmark/cases.mjs')],
    ['/tess/tesseract.esm.min.js', resolve(root, 'node_modules/tesseract.js/dist/tesseract.esm.min.js')],
    ['/tess/worker.min.js', resolve(root, 'node_modules/tesseract.js/dist/worker.min.js')],
    ['/tess/tesseract-core-lstm.wasm.js', resolve(root, 'vendor/tesseract-core/tesseract-core-lstm.wasm.js')],
    ['/tess/tesseract-core-lstm.wasm', resolve(root, 'vendor/tesseract-core/tesseract-core-lstm.wasm')],
    ['/tess/lang/eng.traineddata.gz', resolve(root, 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')],
    ['/assets/prompt.raw', resolve(root, 'assets/reader/prompt.raw')],
    ['/assets/pieces.json', pieces ? resolve(pieces) : vocabulary],
    ...['encoder', 'decoder'].map(name => [`/models/int4/${name}.onnx`, resolve(modelDir, `${name}.onnx`)]),
    ...ortFiles.map(file => [`/ort/${file}`, resolve(root, 'node_modules/onnxruntime-web/dist', file)]),
    ...[...refusals, ...charts].map(chart => [imagePath(chart), resolve(root, imagePath(chart).slice(1))]),
  ]);
  const server = createServer(async (req, res) => {
    if (isolation) {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', [
      "default-src 'none'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
      "worker-src 'self' blob:", "connect-src 'self' blob:", "img-src 'self' data: blob:",
    ].join('; '));
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }

    try {
      const path = new URL(req.url, `http://${host}`).pathname;
      onRequest?.(path);
      const source = files.get(path) ?? (/^\/js\/(core|ocr|reader|engine)\/[\w-]+\.js$/.test(path)
        ? resolve(root, 'dist', path.slice('/js/'.length)) : undefined);
      if (!source) {
        res.writeHead(404).end();
        return;
      }
      const info = await stat(source);
      res.writeHead(200, {
        'Content-Type': types[extname(source)] ?? 'application/octet-stream',
        'Content-Length': info.size,
      });
      if (req.method === 'HEAD') res.end();
      else {
        const stream = createReadStream(source);
        stream.on('error', error => res.destroy(error));
        res.on('close', () => stream.destroy());
        stream.pipe(res);
      }
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(port, host);
  await once(server, 'listening');
  return { server, url: `http://${host}:${server.address().port}/` };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    port: { type: 'string' }, models: { type: 'string' }, pieces: { type: 'string' },
    open: { type: 'boolean' }, wasm: { type: 'boolean' }, threads: { type: 'string', default: '4' },
    'no-isolation': { type: 'boolean' },
  } });
  const { url } = await serve({
    ...values, port: values.port === undefined ? undefined : Number(values.port), isolation: !values['no-isolation'],
  });
  const page = `${url}?run=1&backend=${values.wasm ? 'wasm' : 'auto'}&threads=${encodeURIComponent(values.threads)}`;
  console.log(page);
  if (values.open && process.platform === 'darwin') {
    const chrome = spawn('open', ['-a', 'Google Chrome', page], { stdio: 'inherit' });
    chrome.on('error', error => console.error(error.message));
  }
}
