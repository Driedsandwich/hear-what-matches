import Tesseract from 'tesseract.js';
import type { Worker } from 'tesseract.js';
import { backgroundColor, luminance, luminanceAt } from '../core/raster.js';
import type { Box, Raster, Word } from '../core/types.js';
import { bitmap, imageInput } from './bitmap.js';
import { parseTick } from '../core/text.js';
import { textRegions } from './regions.js';

export function clean(text: string): string {
  return text.replace(/[−–﹣]/g, '-').trim().replace(/\s+/g, ' ');
}

interface Tile {
  box: Box;
  x: number;
  y: number;
  scale: number;
}

/** OCR small text at a useful size and map every reading back to the original pixels. */
async function readAtlas(worker: Worker, raster: Raster, boxes: Box[], numeric = false): Promise<Word[]> {
  if (!boxes.length || boxes.length > 240) return [];
  const bg = luminance(backgroundColor(raster));
  const light = bg >= 128;
  const columns = Math.ceil(boxes.length / 14);
  const rowHeight = 47;
  const columnWidths = Array.from({ length: columns }, () => 0);
  const tiles: Tile[] = boxes.map((box, i) => {
    const scale = Math.min(5, 28 / (box.y1 - box.y0));
    const col = Math.floor(i / 14);
    columnWidths[col] = Math.max(columnWidths[col], Math.ceil((box.x1 - box.x0) * scale) + 35);
    return { box, x: col, y: i % 14 * rowHeight + 12, scale };
  });
  const width = columnWidths.reduce((sum, n) => sum + n, 0);
  const height = Math.min(boxes.length, 14) * rowHeight;
  if (width * height > 3_000_000) return [];
  const tile: Raster = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
  for (const placement of tiles) {
    const { box, y, scale } = placement;
    placement.x = columnWidths.slice(0, placement.x).reduce((sum, n) => sum + n, 12);
    for (let dy = 0; dy < (box.y1 - box.y0) * scale; dy++) for (let dx = 0; dx < (box.x1 - box.x0) * scale; dx++) {
      const sx = box.x0 + (dx + 0.5) / scale - 0.5;
      const sy = box.y0 + (dy + 0.5) / scale - 0.5;
      const left = Math.floor(sx);
      const top = Math.floor(sy);
      const fx = sx - left;
      const fy = sy - top;
      const sample = (x: number, y: number) => x < box.x0 || x >= box.x1 || y < box.y0 || y >= box.y1
        ? bg : luminanceAt(raster.data, (y * raster.width + x) * 4);
      const original = (1 - fy) * ((1 - fx) * sample(left, top) + fx * sample(left + 1, top)) +
        fy * ((1 - fx) * sample(left, top + 1) + fx * sample(left + 1, top + 1));
      const ink = (bg - original) * (light ? 1 : -1);
      const shade = 255 - Math.min(255, Math.max(0, (ink - 9) * 1.5));
      const p = ((y + dy) * width + placement.x + dx) * 4;
      tile.data[p] = tile.data[p + 1] = tile.data[p + 2] = shade;
    }
  }
  await worker.setParameters({
    tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
    tessedit_char_whitelist: numeric ? '0123456789,.%+-−' : '',
  });
  const image = bitmap(tile, { x0: 0, y0: 0, x1: width, y1: height }, 1, true);
  const { data } = await worker.recognize(imageInput(image), {}, { blocks: true });
  const matches = new Map<Tile, { text: string; conf: number; x: number }[]>();
  for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs) {
    for (const line of paragraph.lines) for (const word of line.words) {
      const x = (word.bbox.x0 + word.bbox.x1) / 2 - 12;
      const y = (word.bbox.y0 + word.bbox.y1) / 2 - 12;
      const t = tiles.find(t => x >= t.x - 4 && x <= t.x + (t.box.x1 - t.box.x0) * t.scale + 4 &&
        y >= t.y - 4 && y <= t.y + (t.box.y1 - t.box.y0) * t.scale + 4);
      if (!t) continue;
      const words = matches.get(t) ?? [];
      words.push({ text: clean(word.text), conf: word.confidence, x });
      matches.set(t, words);
    }
  }
  return [...matches].map(([t, words]) => ({
    ...t.box, text: words.sort((a, b) => a.x - b.x).map(w => w.text).join(' '),
    conf: Math.min(...words.map(w => w.conf)),
  })).filter(w => w.text);
}

/** Retry text in long aligned bands containing numbers, including missed glyphs. */
function numberRegions(boxes: Box[], words: Word[], raster: Raster): Box[] {
  const anchors = words.filter(w => parseTick(w.text));
  const selected = new Set<Box>();
  for (const alongX of [true, false]) {
    const extent = alongX ? raster.width : raster.height;
    const at = (box: Box) => alongX ? (box.x0 + box.x1) / 2 : (box.y0 + box.y1) / 2;
    const align = (box: Box) => alongX ? (box.y0 + box.y1) / 2 : box.x1;
    for (const a of anchors) {
      const slack = Math.max(3, (a.y1 - a.y0) * 0.44);
      const aligned = anchors.filter(w => Math.abs(align(w) - align(a)) <= slack);
      if (aligned.length < 2 || Math.max(...aligned.map(at)) - Math.min(...aligned.map(at)) < extent * 0.13) continue;
      for (const b of boxes) {
        if (Math.abs(align(b) - align(a)) > slack || b.x1 - b.x0 > (b.y1 - b.y0) * 5.6 ||
            Math.abs((b.y1 - b.y0) - (a.y1 - a.y0)) > (a.y1 - a.y0) * 0.64) continue;
        const original = words.find(w => w.x0 === b.x0 && w.x1 === b.x1 && w.y0 === b.y0 && w.y1 === b.y1);
        if (!original || original.conf < 61 || !parseTick(original.text)) selected.add(b);
      }
    }
  }
  return [...selected].slice(0, 60);
}

export async function readRegions(worker: Worker, raster: Raster): Promise<Word[]> {
  const boxes = textRegions(raster);
  const words = await readAtlas(worker, raster, boxes);
  const retry = numberRegions(boxes, words, raster);
  if (!retry.length) return words;
  const digits = await readAtlas(worker, raster, retry, true);
  await worker.setParameters({ tessedit_char_whitelist: '' });
  for (const digit of digits) {
    if (digit.conf < 34 || !parseTick(digit.text)) continue;
    const word = words.find(w => w.x0 === digit.x0 && w.x1 === digit.x1 && w.y0 === digit.y0 && w.y1 === digit.y1);
    if (!word) words.push({ ...digit, text: '', numericText: digit.text, numericConfidence: digit.conf });
    else if (word.text !== digit.text) {
      word.numericText = digit.text;
      word.numericConfidence = digit.conf;
    }
  }
  return words;
}
