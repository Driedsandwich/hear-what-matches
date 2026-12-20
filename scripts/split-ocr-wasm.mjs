// Split the exact payload produced by the vendored Emscripten SINGLE_FILE build.
import { readFile, writeFile } from 'node:fs/promises';

const core = new URL('../vendor/tesseract-core/tesseract-core-lstm.wasm.js', import.meta.url);
const binaryName = 'tesseract-core-lstm.wasm';
const source = await readFile(core, 'utf8');
const marker = /function findWasmBinary\(\)\{var f="data:application\/octet-stream;base64,([A-Za-z0-9+/=]+)";return f\}/;
const entry = marker.exec(source);
const loader = 'function getBinaryPromise(binaryFile){return Promise.resolve().then(()=>getBinarySync(binaryFile))}';
if (!entry || !source.includes(loader)) {
  throw new Error('Expected an embedded Emscripten 3.1.69 OCR runtime');
}
const binary = Buffer.from(entry[1], 'base64');
if (!WebAssembly.validate(binary)) throw new Error('Invalid embedded WebAssembly payload');
const glue = source.replace(marker, 'function findWasmBinary(){return ENVIRONMENT_IS_WORKER&&typeof self.chartOcrWasmUrl==="string"?self.chartOcrWasmUrl:scriptDirectory+' +
  JSON.stringify(binaryName) + '}').replace(loader,
  'function getBinaryPromise(binaryFile){if(!wasmBinary&&readAsync&&!ENVIRONMENT_IS_NODE){return readAsync(binaryFile).then(buffer=>new Uint8Array(buffer))}return Promise.resolve().then(()=>getBinarySync(binaryFile))}');
await writeFile(new URL(binaryName, core), binary);
await writeFile(core, glue);
console.log(`Split OCR core into ${Buffer.byteLength(glue)} bytes of JavaScript and ${binary.length} bytes of WebAssembly`);
