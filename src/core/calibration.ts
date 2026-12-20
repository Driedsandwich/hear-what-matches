import { MATCH_FRACTION } from './budget.js';
import type { Geometry } from './geometry.js';
import { backgroundColor, colorAt, luminance, median } from './raster.js';
import { parseTick } from './text.js';
import type { Axes, Box, Raster, Tick, Word } from './types.js';

type Side = 'left' | 'right' | 'bottom' | 'top';

interface Anchor {
  pixel: number;
  registered?: boolean;
}

interface NumberWord extends Tick {
  word: Word;
  percent: boolean;
}

export function wordCenter(w: Box, alongX: boolean): number {
  return alongX ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
}

export function validWords(raster: Raster, words: Word[]): Word[] {
  return words.filter(w => (w.text.trim() || w.numericText?.trim()) && Number.isFinite(w.conf) && w.conf >= 0 &&
    [w.x0, w.x1, w.y0, w.y1].every(Number.isFinite) && w.x0 >= 0 && w.y0 >= 0 &&
    w.x1 <= raster.width && w.y1 <= raster.height && w.x0 < w.x1 && w.y0 < w.y1);
}

export function outside(w: Box, bounds: Box, side: Side): boolean {
  switch (side) {
    case 'left': return w.x1 <= bounds.x0 + 2;
    case 'right': return w.x0 >= bounds.x1 - 2;
    case 'top': return w.y1 <= bounds.y0 + 2;
    case 'bottom': return w.y0 >= bounds.y1 - 2;
  }
}

export function unionWords(words: Word[]): Word {
  if (words.length === 1) return words[0];
  return {
    x0: Math.min(...words.map(w => w.x0)), x1: Math.max(...words.map(w => w.x1)),
    y0: Math.min(...words.map(w => w.y0)), y1: Math.max(...words.map(w => w.y1)),
    text: [...words].sort((a, b) => a.x0 - b.x0).map(w => w.text.trim()).join(' '),
    conf: Math.min(...words.map(w => w.conf)),
  };
}

/** Remove a repeated horizontal tick stroke that OCR joined to the word. */
export function separateLeftTicks(raster: Raster, words: Word[], bounds: Box,
  guides: Pick<Geometry, 'xGuides' | 'yGuides'>): Word[] {
  const bg = luminance(backgroundColor(raster));
  const joined = words.flatMap(word => {
    const text = word.text.replace(/\s*[-−–—~]+\s*$/u, '');
    if (!text || text === word.text || !outside(word, bounds, 'left')) return [];
    let start = Math.ceil(word.x1);
    let y0 = word.y1;
    let y1 = word.y0;
    for (let x = start - 1; x > word.x0; x--) {
      const ys: number[] = [];
      for (let y = Math.floor(word.y0); y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, x, y)) - bg) >= 42) ys.push(y);
      }
      if (!ys.length) {
        if (start < word.x1) break;
        continue;
      }
      start = x;
      y0 = Math.min(y0, ys[0]);
      y1 = Math.max(y1, ys.at(-1)!);
    }
    const height = word.y1 - word.y0;
    if (start <= word.x0 + 1 || word.x1 - start < 2 || y1 - y0 > Math.max(2, height * 0.22) ||
        Math.abs((y1 + y0 + 1) / 2 - wordCenter(word, false)) > height * 0.33) return [];
    // Locate the right edge of the retained text, after the gap.
    let end = start - 1;
    while (end > word.x0 + 1) {
      let hit = false;
      for (let y = Math.floor(word.y0); y < word.y1; y++) {
        if (Math.abs(luminance(colorAt(raster, end - 1, y)) - bg) >= 42) hit = true;
      }
      if (hit) break;
      end--;
    }
    return [{ word, end, text }];
  });
  if (joined.length < 2) return words;
  const anchored = joined.filter(({ word }) =>
    guides.yGuides.some(g => Math.abs(g.start - word.x1) <= 3 && g.pixel >= word.y0 && g.pixel <= word.y1) ||
    guides.xGuides.some(g => Math.abs(g.pixel - word.x1) <= 3 && g.start <= word.y0 && g.end >= word.y1));
  const replacements = new Map(joined.filter(({ word }) =>
    anchored.some(other => Math.abs(other.word.x1 - word.x1) <= 1.5) &&
    joined.some(other => other.word !== word && Math.abs(other.word.x1 - word.x1) <= 1.5))
    .map(({ word, end, text }) => [word, { ...word, x1: end, text }]));
  return words.map(word => replacements.get(word) ?? word);
}

export function regression(ticks: Tick[]): { a: number; b: number } {
  const meanX = ticks.reduce((s, t) => s + t.pixel, 0) / ticks.length;
  const meanY = ticks.reduce((s, t) => s + t.value, 0) / ticks.length;
  const a = ticks.reduce((s, t) => s + (t.pixel - meanX) * (t.value - meanY), 0) /
    ticks.reduce((s, t) => s + (t.pixel - meanX) ** 2, 0);
  return { a, b: meanY - a * meanX };
}

function axisLanes(words: Word[], bounds: Box, side: Side, extent: number): NumberWord[][] {
  const alongX = side === 'top' || side === 'bottom';
  const start = alongX ? bounds.x0 : bounds.y0;
  const stop = alongX ? bounds.x1 : bounds.y1;
  const margin = Math.max(extent * 0.08, (stop - start) * 0.66);
  const numbers = words.flatMap(word => {
    const primary = parseTick(word.text);
    const alternate = word.numericText && parseTick(word.numericText);
    const useAlternate = alternate && (!primary || (word.numericConfidence ?? 0) > word.conf + 5);
    const value = useAlternate ? alternate : primary;
    const pixel = wordCenter(word, alongX);
    if (!value || !outside(word, bounds, side) || pixel < start - margin || pixel > stop + margin) return [];
    return [{ ...value, pixel, word: useAlternate ? { ...word, conf: word.numericConfidence ?? 0 } : word,
      text: useAlternate ? word.numericText! : word.text }];
  });
  const height = median(numbers.map(t => t.word.y1 - t.word.y0)) || 10;
  const edge = (w: Word) => alongX ? wordCenter(w, false) : side === 'left' ? w.x1 : w.x0;
  const lanes: NumberWord[][] = [];
  for (const alignment of alongX ? [edge] : [edge, (w: Word) => wordCenter(w, true),
    (w: Word) => side === 'left' ? w.x0 : w.x1]) {
    for (const n of numbers) {
      const near = numbers.filter(t => Math.abs(alignment(t.word) - alignment(n.word)) <= Math.max(2.5, height * 0.32));
      if (near.length < 2 || lanes.some(l => l.length === near.length && l.every(t => near.includes(t)))) continue;
      lanes.push(near.sort((a, b) => a.pixel - b.pixel));
    }
  }
  return lanes.sort((a, b) => b.length - a.length || median(b.map(t => t.word.conf)) - median(a.map(t => t.word.conf)));
}

interface ScaleResult {
  value: Axes['value'];
  range: [number, number];
}

export function findScale(raster: Raster, words: Word[], bounds: Box, horizontal: boolean, guides: Anchor[]):
  ScaleResult | 'insufficient-value-ticks' | 'multiple-value-axes' | 'nonlinear-value-axis' | 'uncertain-calibration' {
  const extent = horizontal ? raster.width : raster.height;
  const lanes = axisLanes(words, bounds, horizontal ? 'bottom' : 'left', extent);
  const opposite = axisLanes(words, bounds, horizontal ? 'top' : 'right', extent);
  if (lanes[0]?.length >= 3 && opposite[0]?.length >= 2 &&
      opposite[0].at(-1)!.pixel - opposite[0][0].pixel >= extent * 0.16) return 'multiple-value-axes';
  const lane = lanes[0]?.length >= 3 ? lanes[0] : opposite[0];
  if (!lane || lane.length < 3) return 'insufficient-value-ticks';
  if (new Set(lane.map(t => t.percent)).size !== 1) return 'nonlinear-value-axis';
  const height = median(lane.map(t => t.word.y1 - t.word.y0));
  const nearGuides = lane.map(t => {
    const usable = guides.filter(g => Math.abs(g.pixel - t.pixel) <= Math.max(3, height * (g.registered ? 1.6 : 0.53)));
    return usable.sort((a, b) => Math.abs(a.pixel - t.pixel) - Math.abs(b.pixel - t.pixel))[0];
  });
  const snapped = nearGuides.filter(g => g).length >= 3 && new Set(nearGuides.filter(g => g)).size >= 3;
  const offsets = lane.flatMap((t, i) => nearGuides[i] ? [t.pixel - nearGuides[i].pixel] : []);
  const offset = snapped ? median(offsets) : 0;
  const coherent = snapped && offsets.every(o => Math.abs(o - offset) <= 0.85);
  const commaGrouping = lane.filter(t => /[1-9]\d{0,2}(,\d{3})+(?:\.\d+)?$/.test(t.text)).length >= 2;
  const candidates = lane.map((t, i) => ({
    ...t,
    value: commaGrouping && /^-?[1-9]\d{0,2}\.\d{3}$/.test(t.text) ? Number(t.text.replace('.', '')) : t.value,
    pixel: (snapped ? nearGuides[i]?.pixel : undefined) ?? (t.pixel - (coherent ? offset : 0)),
  }));
  const span = candidates.at(-1)!.pixel - candidates[0].pixel;
  if (span < extent * 0.19) return 'insufficient-value-ticks';
  const limit = Math.max(snapped ? 1.25 : 1.6, span * (snapped ? 0.003 : 0.005));
  let best: NumberWord[] = [];
  let bestError = Infinity;
  for (const [i, first] of candidates.entries()) for (const last of candidates.slice(i + 1)) {
    if (last.pixel - first.pixel < span * 0.42 || last.value === first.value) continue;
    const slope = (last.value - first.value) / (last.pixel - first.pixel);
    const intercept = first.value - slope * first.pixel;
    const residual = (t: NumberWord) => Math.abs((t.value - intercept) / slope - t.pixel);
    const inliers = candidates.filter(t => residual(t) <= limit);
    const error = inliers.reduce((sum, t) => sum + residual(t), 0);
    if (inliers.length > best.length || (inliers.length === best.length && error < bestError)) {
      best = inliers;
      bestError = error;
    }
  }
  const omitted = candidates.filter(t => !best.includes(t));
  if (best.length < 3 || best.length < Math.ceil(lane.length * 0.78) ||
      omitted.some(t => t.word.conf >= 60) ||
      best.some((t, i) => i > 0 && t.value === best[i - 1].value)) return 'nonlinear-value-axis';
  const { a, b } = regression(best);
  const fitSpan = best.at(-1)!.pixel - best[0].pixel;
  const min = Math.min(horizontal ? bounds.x0 : bounds.y0, best[0].pixel);
  const max = Math.max(horizontal ? bounds.x1 : bounds.y1, best.at(-1)!.pixel);
  if (!Number.isFinite(a) || !a || fitSpan < (max - min) * 0.59) return 'uncertain-calibration';
  const residual = Math.max(...best.map(t => Math.abs((t.value - b) / a - t.pixel)));
  const registered = best.filter(t => nearGuides[lane.findIndex(o => o.word === t.word)]).length;
  const extrapolation = (max - min - fitSpan) / fitSpan;
  const uncertainty = (residual + (snapped && registered === best.length ? 0.55 : coherent ? 0.75 : 0.95)) *
    (1 + extrapolation);
  if (uncertainty > (max - min) * MATCH_FRACTION) return 'uncertain-calibration';
  return {
    value: {
      a, b, uncertainty, percent: best.every(t => t.percent),
      ticks: best.map(({ pixel, value, text }) => ({ pixel, value, text })),
      ...(omitted.length ? { excludedTicks: omitted.map(({ pixel, value, text }) =>
        ({ pixel, value, text, reason: 'low-confidence-ocr' as const })) } : {}),
    },
    range: [min, max],
  };
}
