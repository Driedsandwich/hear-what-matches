import type * as Ort from 'onnxruntime-web';
import { decode, displayTable, eosToken, startToken } from './decode.js';
import { patchWidth } from './preprocess.js';
import type { Patches } from './preprocess.js';

type Runtime = typeof Ort;
type ModelInput = string | Uint8Array;

export class DePlotReader {
  private constructor(
    private readonly ort: Runtime,
    private readonly encoder: Ort.InferenceSession,
    private readonly decoder: Ort.InferenceSession,
    private readonly pieces: readonly string[],
  ) {}

  static async create(
    ort: Runtime, encoderSource: ModelInput, decoderSource: ModelInput,
    pieces: readonly string[], options: Ort.InferenceSession.SessionOptions,
  ): Promise<DePlotReader> {
    const session = (source: ModelInput) => typeof source === 'string'
      ? ort.InferenceSession.create(source, options)
      : ort.InferenceSession.create(source, options);
    const encoder = await session(encoderSource);
    try {
      const decoder = await session(decoderSource);
      return new DePlotReader(ort, encoder, decoder, pieces);
    } catch (error) {
      await encoder.release();
      throw error;
    }
  }

  async read(patches: Patches, onLine?: (line: string) => void, maxTokens = 256) {
    const { Tensor } = this.ort;
    const mask = new Tensor('float32', patches.mask, [1, patches.mask.length]);
    const pixels = new Tensor('float32', patches.values, [1, patches.mask.length, patchWidth]);
    const start = performance.now();
    const cross = await this.encoder.run({ patches: pixels, mask });
    const encoderMs = performance.now() - start;
    const empties = new Tensor('float32', new Float32Array(0), [1, 12, 0, 64]);
    const pastNames = this.decoder.inputNames.filter(name => name.startsWith('past_'));
    let past: Ort.InferenceSession.FeedsType = Object.fromEntries(pastNames.map(name => [name, empties]));
    const ids: number[] = [];
    let id = startToken;
    let linesSent = 0;
    let text = '';
    try {
      for (let step = 0; step < maxTokens; step++) {
        const input = new Tensor('int64', BigInt64Array.of(BigInt(id)), [1, 1]);
        const result = await this.decoder.run({ token: input, mask, ...cross, ...past });
        const logits = result.logits as Ort.Tensor;
        const scores = await logits.getData(true) as Float32Array;
        id = 0;
        for (let i = 1; i < scores.length; i++) {
          if (scores[i] > scores[id]) id = i;
        }
        for (const value of new Set(Object.values(past))) (value as Ort.Tensor).dispose();
        past = Object.fromEntries(pastNames.map(name => [
          name, result[name.replace(/^past_/, 'present_')],
        ]));
        logits.dispose();
        input.dispose();
        ids.push(id);
        text = decode(ids, this.pieces);
        if (onLine) {
          const lines = displayTable(text).split('\n');
          const completeCount = lines.length - (id === eosToken ? 0 : 1);
          while (linesSent < completeCount) {
            const line = lines[linesSent++].trim();
            if (line) onLine(line);
          }
        }
        if (id === eosToken) break;
      }
      return { table: text, ids, complete: id === eosToken, encoderMs };
    } finally {
      mask.dispose();
      pixels.dispose();
      for (const value of new Set([...Object.values(cross), ...Object.values(past)])) {
        (value as Ort.Tensor).dispose();
      }
    }
  }

  async release() {
    await Promise.all([this.encoder.release(), this.decoder.release()]);
  }
}
