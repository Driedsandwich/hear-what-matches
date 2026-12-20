import Tesseract from 'tesseract.js';
import type { Worker, WorkerOptions } from 'tesseract.js';
import { colorAt, findFrame, luminance, validRaster } from '../core/raster.js';
import type { Frame, Side } from '../core/raster.js';
import { parseTick } from '../core/text.js';
import type { Box, Raster, Word } from '../core/types.js';
import { bitmap, imageInput } from './bitmap.js';

export interface ChartOcr {
  read(raster: Raster): Promise<Word[]>;
  close(): Promise<void>;
}

export interface ChartOcrOptions extends Partial<WorkerOptions> {
  /** Override the WASM URL when serving the split core from a custom corePath. */
  wasmPath?: string;
}

function textCell(raster: Raster, frame: Frame, side: Side, i: number): Box | null {
  const horizontal = side === 'bottom' || side === 'top';
  const limit = horizontal ? raster.width : raster.height;
  const direction = side === 'bottom' || side === 'right' ? 1 : -1;
  const ticks = frame.ticks[side];
  const p = ticks[i];
  const { plot } = frame;
  const axis = side === 'bottom' ? plot.y1 : side === 'top' ? plot.y0 :
    side === 'left' ? plot.x0 : plot.x1;
  const before = ticks[i - 1] ?? p - (ticks[i + 1] - p || limit * 0.15);
  const after = ticks[i + 1] ?? p + (p - ticks[i - 1] || limit * 0.15);
  const halfHeight = Math.round(raster.height * 0.031);
  const start = Math.max(0, Math.ceil(horizontal ? (p + before) / 2 : Math.max((p + before) / 2, p - halfHeight)));
  const end = Math.min(limit, Math.ceil(horizontal ? (p + after) / 2 : Math.min((p + after) / 2, p + halfHeight + 1)));
  const bg = luminance(frame.background);
  const unit = Math.min(raster.width, raster.height);
  const begin = Math.max(3, Math.ceil(unit * 0.015));
  const depthLimit = horizontal ? Math.round(raster.height * 0.088) : Math.round(raster.width * 0.16);
  const gap = Math.max(3, Math.round(unit * 0.009));
  let box: Box | null = null;
  let last = -Infinity;
  for (let step = begin; step <= depthLimit; step++) {
    const q = axis + step * direction;
    if (q < 0 || q >= (horizontal ? raster.height : raster.width)) break;
    for (let n = start; n < end; n++) {
      const x = horizontal ? n : q;
      const y = horizontal ? q : n;
      const contrast = Math.abs(luminance(colorAt(raster, x, y)) - bg);
      if (contrast < 68) continue;
      last = step;
      if (box) {
        box.x0 = Math.min(box.x0, x);
        box.x1 = Math.max(box.x1, x + 1);
        box.y0 = Math.min(box.y0, y);
        box.y1 = Math.max(box.y1, y + 1);
      } else {
        box = { x0: x, x1: x + 1, y0: y, y1: y + 1 };
      }
    }
    if (box && step - last >= gap) break;
  }
  return box && box.x1 - box.x0 >= 2 && box.y1 - box.y0 >= 3 ? box : null;
}

function clean(text: string): string {
  return text.replace(/[−–﹣]/g, '-').trim().replace(/\s+/g, ' ');
}

async function readCompactCodes(worker: Worker, raster: Raster, frame: Frame, words: Word[]): Promise<Word[]> {
  if (words.length < 4 || !words.every(w => w.x1 - w.x0 <= (w.y1 - w.y0) * 2.3 &&
      /^[\p{L}\p{N}|]{1,3}$/u.test(w.text))) return words;

  // Layout context helps OCR distinguish short repeated codes from isolated glyphs.
  // Every tile keeps its own OCR position. No sequence of suffixes is assumed.
  const rowHeight = Math.max(...words.map(w => w.y1 - w.y0)) + 14;
  const width = Math.max(...words.map(w => w.x1 - w.x0)) + 22;
  const height = rowHeight * words.length;
  const tile: Raster = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  for (let i = 0; i < tile.data.length; i += 4) tile.data.set([...frame.background, 255], i);
  for (const [i, word] of words.entries()) {
    for (let y = word.y0; y < word.y1; y++) {
      const start = (y * raster.width + word.x0) * 4;
      const length = 4 * (word.x1 - word.x0);
      const target = ((i * rowHeight + 5 + y - word.y0) * width + 5) * 4;
      tile.data.set(raster.data.subarray(start, start + length), target);
    }
  }
  await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK });
  const image = bitmap(tile, { x0: 0, y0: 0, x1: width, y1: height }, 2, frame.light);
  const { data } = await worker.recognize(imageInput(image), {}, { blocks: true });
  const recognized = new Map<number, { text: string; conf: number }>();
  for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs) {
    for (const line of paragraph.lines) {
      const row = Math.floor(((line.bbox.y0 + line.bbox.y1) / 2 - 12) / (2 * rowHeight));
      if (row >= 0 && row < words.length && line.words.length === 1) {
        recognized.set(row, { text: clean(line.words[0].text), conf: line.words[0].confidence });
      }
    }
  }
  const counts = new Map<string, number>();
  for (const word of recognized.values()) {
    const code = /^([A-Za-z])\d$|^\d([A-Za-z])$/.exec(word.text);
    const affix = code?.[1] ? `${code[1]}#` : code?.[2] ? `#${code[2]}` : null;
    if (affix) counts.set(affix, (counts.get(affix) ?? 0) + 1);
  }
  const pattern = [...counts].find(([, count]) => count > words.length / 2)?.[0];
  if (!pattern) return words;
  const digitFirst = pattern.startsWith('#');
  const affixAt = digitFirst ? 1 : 0;
  const digitAt = digitFirst ? 0 : 1;
  const updated = [...words];
  for (const [i, word] of words.entries()) {
    const choice = recognized.get(i);
    if (choice?.text.length !== 2 || choice.text[affixAt] !== pattern[affixAt]) continue;
    if (/^\d$/.test(choice.text[digitAt])) {
      updated[i] = { ...word, ...choice };
      continue;
    }
    const bg = luminance(frame.background);
    const gaps: number[] = [];
    for (let x = word.x0 + 1; x < word.x1 - 1; x++) {
      let ink = false;
      for (let y = word.y0; y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, x, y)) - bg) >= 95) ink = true;
      }
      if (!ink) gaps.push(x);
    }
    const center = (word.x0 + word.x1) / 2;
    const split = gaps.sort((a, b) => Math.abs(a - center) - Math.abs(b - center))[0];
    if (split === undefined || Math.abs(split - center) > (word.x1 - word.x0) * 0.2) continue;
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_CHAR });
    const glyph = digitFirst ? { ...word, x1: split } : { ...word, x0: split + 1 };
    const { data: number } = await worker.recognize(imageInput(bitmap(raster, glyph, 3, frame.light)));
    const digit = clean(number.text);
    if (/^\d$/.test(digit) && number.confidence >= 85) {
      updated[i] = { ...word, text: pattern.replace('#', digit), conf: Math.min(choice.conf, number.confidence) };
    }
  }
  return updated;
}

async function readCell(worker: Worker, raster: Raster, box: Box, light: boolean): Promise<Word | null> {
  for (const scale of [2, 3, 4]) {
    const { data } = await worker.recognize(imageInput(bitmap(raster, box, scale, light)), {}, { blocks: true });
    const text = clean(data.text);
    const bounds = (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words.map(w => w.bbox))));
    if (!text || !bounds.length) continue;
    const width = Math.max(...bounds.map(b => b.x1)) - Math.min(...bounds.map(b => b.x0));
    const height = Math.max(...bounds.map(b => b.y1)) - Math.min(...bounds.map(b => b.y0));
    // A high-confidence token may cover only a fragment or one compression speck.
    if (width >= (box.x1 - box.x0) * scale * 0.8 && height >= (box.y1 - box.y0) * scale * 0.65) {
      return { ...box, text, conf: data.confidence };
    }
  }
  return null;
}

/**
 * Reuse one worker for multiple rasters. Browser builds use Tesseract's browser
 * worker and accept its workerPath/corePath/langPath settings for self-hosting.
 * Pass langPath to use a local traineddata directory from Node.
 */
export async function createChartOcr(options: ChartOcrOptions = {}, languages = 'eng'): Promise<ChartOcr> {
  const { wasmPath, ...settings } = options;
  const browser = typeof process === 'undefined' || !process.versions?.node;
  let relay: string | undefined;
  const knownCore = settings.corePath && /(?:^|\/)tesseract-core-lstm\.wasm\.js$/.test(settings.corePath);
  if (browser && (!settings.corePath || wasmPath || knownCore)) {
    const core = settings.corePath ? new URL(settings.corePath, document.baseURI) :
      new URL('../../vendor/tesseract-core/tesseract-core-lstm.wasm.js', import.meta.url);
    const wasm = wasmPath ? new URL(wasmPath, document.baseURI) : settings.corePath ?
      new URL('tesseract-core-lstm.wasm', core) :
      new URL('../../vendor/tesseract-core/tesseract-core-lstm.wasm', import.meta.url);
    // Tesseract loads the core with importScripts, which does not set the script
    // URL for Emscripten. Supply the binary URL in the same worker.
    relay = URL.createObjectURL(new Blob([
      `self.chartOcrWasmUrl=${JSON.stringify(wasm.href)};importScripts(${JSON.stringify(core.href)});`,
    ], { type: 'text/javascript' }));
    settings.corePath = `${relay}#.js`;
  }
  let worker: Worker;
  try {
    worker = await Tesseract.createWorker(languages, Tesseract.OEM.LSTM_ONLY, settings);
  } finally {
    if (relay) URL.revokeObjectURL(relay);
  }
  let queue: Promise<unknown> = Promise.resolve();
  let closed = false;

  async function read(raster: Raster): Promise<Word[]> {
    if (!validRaster(raster)) return [];
    const frame = findFrame(raster);
    const words: Word[] = [];
    if (frame && frame.ticks.left.length && frame.ticks.bottom.length) {
      for (const side of ['left', 'bottom', 'right', 'top'] as const) {
        await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE });
        const labels: Word[] = [];
        for (let i = 0; i < frame.ticks[side].length; i++) {
          const box = textCell(raster, frame, side, i);
          if (!box) continue;
          const word = await readCell(worker, raster, box, frame.light);
          if (word) labels.push(word);
        }
        const codes = await readCompactCodes(worker, raster, frame, labels);
        if (codes === labels && labels.filter(w => parseTick(w.text)).length >= Math.max(3, labels.length / 2)) {
          await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SINGLE_LINE });
          for (const word of labels) {
            if (word.conf >= 90) continue;
            const { data } = await worker.recognize(imageInput(bitmap(raster, word, 4, frame.light)));
            const text = clean(data.text);
            if (parseTick(text) && data.confidence > word.conf) {
              word.text = text;
              word.conf = data.confidence;
            }
          }
        }
        words.push(...codes);
      }
      return words;
    }
    await worker.setParameters({ tessedit_pageseg_mode: Tesseract.PSM.SPARSE_TEXT });
    const scale = raster.height < 700 ? 2 : 1;
    const box = { x0: 0, y0: 0, x1: raster.width, y1: raster.height };
    const { data } = await worker.recognize(imageInput(bitmap(raster, box, scale, frame?.light ?? true)), {}, { blocks: true });
    for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs) {
      for (const line of paragraph.lines) for (const word of line.words) {
        const text = clean(word.text);
        if (!text) continue;
        // The bitmap has a twelve-pixel OCR border independent of the scale.
        const x0 = (word.bbox.x0 - 12) / scale;
        const x1 = (word.bbox.x1 - 12) / scale;
        const y0 = (word.bbox.y0 - 12) / scale;
        const y1 = (word.bbox.y1 - 12) / scale;
        words.push({ text, x0, x1, y0, y1, conf: word.confidence });
      }
    }
    return words;
  }

  return {
    read(raster) {
      if (closed) return Promise.reject(new Error('The OCR worker is closed'));
      const result = queue.then(() => read(raster));
      queue = result.catch(() => {});
      return result;
    },
    async close() {
      if (closed) return;
      closed = true;
      await queue;
      await worker.terminate();
    },
  };
}
