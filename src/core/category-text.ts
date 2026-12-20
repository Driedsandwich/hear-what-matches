import { outside, wordCenter } from './calibration.js';
import { backgroundColor, colorAt, luminance, median } from './raster.js';
import { labelKey } from './text.js';
import type { Axes, Box, Raster, Word } from './types.js';

interface Glyph {
  width: number;
  rows: number[][];
}

function glyphs(raster: Raster, box: Box, background: number): Glyph[] {
  const columns: number[][] = [];
  for (let x = Math.max(0, Math.floor(box.x0)); x < Math.min(raster.width, Math.ceil(box.x1)); x++) {
    const ys: number[] = [];
    for (let y = Math.max(0, Math.floor(box.y0)); y < Math.min(raster.height, Math.ceil(box.y1)); y++) {
      if (Math.abs(luminance(colorAt(raster, x, y)) - background) >= 75) ys.push(y);
    }
    columns.push(ys);
  }
  const result: Glyph[] = [];
  for (let i = 0; i < columns.length; i++) {
    if (!columns[i].length) continue;
    const start = i;
    while (i + 1 < columns.length && columns[i + 1].length) i++;
    const group = columns.slice(start, i + 1);
    const y0 = Math.min(...group.flat());
    const y1 = Math.max(...group.flat());
    const rows = Array.from({ length: y1 - y0 + 1 }, (_, y) =>
      group.flatMap((col, x) => col.includes(y + y0) ? [x] : []));
    result.push({ width: group.length, rows });
  }
  return result;
}

function upright({ width, rows }: Glyph): boolean {
  return rows.length >= 5 && width <= Math.max(2, rows.length * 0.26) && rows.every(row => row.length > 0);
}

function chevron({ width, rows }: Glyph): boolean {
  if (rows.length < 6 || width < rows.length * 0.45 || width > rows.length * 1.25) return false;
  const span = (row: number[]) => row.length ? row.at(-1)! - row[0] + 1 : 0;
  const middle = Math.round(rows.length * 0.35);
  const lower = Math.round(rows.length * 0.72);
  const nearTop = median(rows.slice(0, middle).map(span));
  const nearBottom = median(rows.slice(lower).map(span));
  return nearTop >= width * 0.72 && nearBottom <= nearTop * 0.57 &&
    span(rows[middle]) > span(rows[lower]) && rows.slice(0, middle).some(row => span(row) > row.length + 1);
}

export function addCategoryReadings(raster: Raster, words: Word[], axes: Axes): void {
  const labels = axes.categories.map(c => labelKey(c.label ?? ''));
  const letters = labels.filter(s => /^[a-z]$/.test(s)).length;
  const numbers = labels.filter(s => /^\d+$/.test(s)).length;
  const roman = new Set(labels.filter(s => /^(?:iv|vi{0,3}|ix|xi{0,3})$/.test(s))).size >= 2;
  const horizontal = axes.kind === 'hbar';
  const side = horizontal ? 'left' : 'bottom';
  const band = words.filter(w => outside(w, axes.plot, side));
  const sources = axes.categories.map((c, i) => band.find(w => labelKey(w.text) === labels[i] &&
    Math.abs(wordCenter(w, !horizontal) - c.pixel) <= Math.max(4, (w.y1 - w.y0) * 0.8)));
  const known = sources.filter((source): source is Word => source !== undefined);
  const background = luminance(backgroundColor(raster));
  for (const [i, category] of axes.categories.entries()) {
    const source = sources[i];
    const key = labels[i];
    const alternatives = [...source?.alternatives ?? []];
    if (source?.numericText && numbers >= Math.max(3, labels.length * 0.65) && !/^\d+$/.test(key) &&
        /^\d+$/.test(source.numericText) && (source.numericConfidence ?? 0) >= Math.max(88, source.conf + 5)) {
      alternatives.push(source.numericText);
    }
    const singleLetter = letters >= 2 && /^(?:\||([a-z])\1)$/.test(key);
    if (source && /^\S{1,6}$/.test(key) && (roman || singleLetter)) {
      const shapes = glyphs(raster, source, background);
      if (roman) {
        const reading = shapes.map(g => upright(g) ? 'I' : chevron(g) ? 'V' : '?').join('');
        if (/^(?:I{1,3}|IV|VI{0,3})$/.test(reading)) alternatives.push(reading);
      }
      if (singleLetter && shapes.length === 1) {
        if (/^([a-z])\1$/.test(key) && shapes[0].width >= shapes[0].rows.length * 0.43 &&
            shapes[0].width <= shapes[0].rows.length * 0.92) alternatives.push(key[0]);
        if (key === '|' && upright(shapes[0])) alternatives.push('I');
      }
    }
    if (roman && !horizontal && !category.label && known.length >= 3) {
      const y0 = median(known.map(w => w.y0));
      const y1 = median(known.map(w => w.y1));
      const pad = Math.max(3, (y1 - y0) * 0.53);
      const shapes = glyphs(raster, { x0: category.pixel - pad, x1: category.pixel + pad, y0, y1 }, background);
      if (shapes.length === 1 && upright(shapes[0]) && shapes[0].rows.length >= (y1 - y0) * 0.8) {
        alternatives.push('I');
      }
    }
    const distinct = [...new Set(alternatives.filter(label => labelKey(label) && labelKey(label) !== key))];
    if (distinct.length) category.labelAlternatives = distinct;
  }
}
