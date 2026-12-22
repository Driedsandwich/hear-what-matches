// Splits encoder.onnx and decoder.onnx into numbered parts for a static host with a file size limit.
// Usage: node scripts/split-weights.mjs <model directory> <output directory> [part size in MiB]
import { mkdir, open, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [source, target, mib = '40'] = process.argv.slice(2);
const partBytes = Number(mib) * 1024 * 1024;
if (!source || !target || !Number.isSafeInteger(partBytes) || partBytes < 1) {
  console.error('Usage: node scripts/split-weights.mjs <model directory> <output directory> [part size in MiB]');
  process.exit(2);
}
await mkdir(target, { recursive: true });
for (const file of ['encoder.onnx', 'decoder.onnx']) {
  const input = await open(join(source, file));
  try {
    const { size } = await input.stat();
    for (let index = 0; index * partBytes < size; index++) {
      const bytes = Buffer.alloc(Math.min(partBytes, size - index * partBytes));
      await input.read(bytes, 0, bytes.length, index * partBytes);
      await writeFile(join(target, `${file}.${String(index).padStart(3, '0')}`), bytes);
    }
    console.log(`${file}: ${Math.ceil(size / partBytes)} parts`);
  } finally {
    await input.close();
  }
}
console.log(`modelPartBytes: ${partBytes}`);
