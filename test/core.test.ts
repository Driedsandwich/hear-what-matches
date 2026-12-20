import assert from 'node:assert/strict';
import { test } from '@vitest/runner';
import { check, measureMarks, prepareCheck, readAxes } from '../src/core/index.js';
import type { Claim, Raster, Word } from '../src/core/index.js';
import { parseTick } from '../src/core/text.js';

function drawing() {
  const width = 200;
  const height = 150;
  const raster: Raster = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
  function fill(x0: number, y0: number, x1: number, y1: number, color = [10, 10, 10]) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      raster.data.set(color, (y * width + x) * 4);
    }
  }
  function segment(x0: number, y0: number, x1: number, y1: number) {
    for (let x = x0; x <= x1; x++) {
      const y = Math.round(y0 + (y1 - y0) * (x - x0) / (x1 - x0));
      fill(x, y, x, y, [36, 85, 164]);
    }
  }
  const words: Word[] = [];
  const plot = { x0: 32, x1: 182, y0: 16, y1: 116 };
  fill(plot.x0, plot.y0, plot.x0, plot.y1);
  fill(plot.x0, plot.y1, plot.x1, plot.y1);
  function left(pixel: number, text: string) {
    fill(plot.x0 - 4, pixel, plot.x0, pixel);
    words.push({ x0: 10, x1: 24, y0: pixel - 4, y1: pixel + 4, text, conf: 95 });
  }
  function bottom(pixel: number, text: string) {
    fill(pixel, plot.y1, pixel, plot.y1 + 4);
    words.push({ x0: pixel - 7, x1: pixel + 7, y0: 124, y1: 133, text, conf: 95 });
  }
  return { raster, fill, segment, words, plot, left, bottom };
}

function vertical() {
  const d = drawing();
  for (const [y, text] of [[16, '100'], [66, '50'], [116, '0']] as const) d.left(y, text);
  const candidates = [[59, 'Alpha', 35], [107, 'Beta', 70], [155, 'Gamma', 58]] as const;
  const claim = { rows: candidates.map(([, label, value]) => ({ label, value })) };
  for (const [x, name, value] of candidates) {
    d.bottom(x, name);
    d.fill(x - 10, 116 - value, x + 10, 115, [36, 85, 164]);
  }
  return { ...d, claim };
}

test('measures a vertical bar independently and projects a conflicting claim', () => {
  const d = vertical();
  const axes = readAxes(d.raster, d.words);
  assert.equal(axes.status, 'ok');
  assert.deepEqual(axes.plot, d.plot);
  assert.equal(axes.kind, 'vbar');
  assert.equal(axes.value.ticks.length, 3);
  const marks = measureMarks(d.raster, axes);
  assert.equal(marks[1].value, 70.5);
  const claim = { rows: d.claim.rows.map((row, i) => i === 1 ? { ...row, value: 80 } : row) };
  const result = check(d.raster, d.words, claim);
  assert.deepEqual(result.rows.map(r => r.status), ['match', 'differs', 'match']);
  assert.deepEqual(result.rows[1].claimedPoint, { x: 107, y: 36 });
  assert.deepEqual(result.rows[1].measuredPoint, { x: 107, y: 45.5 });
});

test('checks a horizontal bar against a percentage axis in fractional units', () => {
  const d = drawing();
  for (const [x, text] of [[32, '0%'], [82, '50 %'], [132, '100％']] as const) d.bottom(x, text);
  d.left(38, 'First group');
  d.left(68, 'Second group');
  d.left(98, 'Third group');
  for (const [y, value] of [[38, 42], [68, 83], [98, 31]]) {
    d.fill(33, y - 7, 32 + value, y + 7, [136, 46, 52]);
  }
  const claim = { rows: [
    { label: 'First group', value: 0.42 }, { label: 'Second group', value: 0.83 },
    { label: 'Third group', value: 0.31 },
  ] };
  const result = check(d.raster, d.words, claim);
  assert.equal(result.axes?.kind, 'hbar');
  assert.equal(result.axes.value.percent, true);
  assert.deepEqual(result.rows.map(r => r.status), ['match', 'match', 'match']);
  assert.deepEqual(result.rows[0].measuredPoint, { x: 74.5, y: 38 });

  const percentagePoints = claim.rows.map(row => ({ ...row, value: row.value * 100 }));
  const whole = check(d.raster, d.words, { rows: percentagePoints });
  assert.ok(whole.rows.every(row => row.status === 'match'));
  assert.deepEqual(whole.rows[0].claimedPoint, result.rows[0].claimedPoint);
  for (const rows of [
    [percentagePoints[0], ...claim.rows.slice(1)],
    [claim.rows[0], ...percentagePoints.slice(1)],
    percentagePoints.map(row => ({ ...row, value: row.value * 10 })),
  ]) {
    assert.ok(check(d.raster, d.words, { rows }).rows.every(row => row.status !== 'match'));
  }

  const bottomUp = check(d.raster, d.words, { rows: [...claim.rows].reverse() });
  assert.deepEqual(bottomUp.rows.map(r => [r.index, r.row.label, r.status]), [
    [0, 'Third group', 'match'], [1, 'Second group', 'match'], [2, 'First group', 'match'],
  ]);
  const values = claim.rows.map(r => r.value);
  const mislabelled = [...claim.rows].reverse().map((r, i) => ({ ...r, value: values[i] }));
  assert.deepEqual(check(d.raster, d.words, { rows: mislabelled }).rows.map(r => r.status), ['differs', 'match', 'differs']);
  const shuffled = [claim.rows[1], claim.rows[0], claim.rows[2]];
  assert.deepEqual(check(d.raster, d.words, { rows: shuffled }).rows.map(r => r.status), ['label-differs', 'label-differs', 'match']);
});

test('samples an unmarked line at the category pixels', () => {
  const d = drawing();
  for (const [y, text] of [[16, '10'], [66, '0'], [116, '−10']] as const) d.left(y, text);
  d.bottom(51, 'Sun');
  d.bottom(100, 'Moon');
  d.bottom(161, 'Star');
  d.segment(51, 81, 100, 46);
  d.segment(100, 46, 161, 31);
  const result = check(d.raster, d.words, { rows: [
    { label: 'Sun', value: -3 }, { label: 'Moon', value: 4 }, { label: 'Star', value: 7 },
  ] });
  assert.equal(result.axes?.kind, 'line');
  assert.equal(result.axes.unevenCategories, true);
  assert.deepEqual(result.rows.map(r => r.status), ['match', 'match', 'match']);
  assert.deepEqual(result.rows.map(r => r.measuredPoint?.y), [81, 46, 31]);
});

test('does not measure the endpoint of a bar at the frame edge', () => {
  const d = vertical();
  d.fill(97, 16, 117, 115, [36, 85, 164]);
  const result = check(d.raster, d.words, {
    rows: d.claim.rows.map((row, i) => i === 1 ? { ...row, value: 100 } : row),
  });
  assert.deepEqual(result.rows.map(r => r.status), ['match', 'unreadable', 'match']);
  assert.equal(result.rows[1].reason, 'clipped-mark');
});

test('dark bars can share an axis of the same color', () => {
  const { raster, words, claim } = frameless(false, false);
  for (let p = 0; p < raster.data.length; p += 4) {
    if (raster.data[p] !== 255) raster.data.set([32, 32, 32], p);
  }
  for (let x = 55; x < 393; x++) raster.data.set([32, 32, 32], (215 * raster.width + x) * 4);
  const result = check(raster, words, claim);
  assert.deepEqual(result.rows.map(r => r.status), ['match', 'match', 'match']);
  const scaled = { rows: claim.rows.map(row => ({ ...row, value: row.value * 100 })) };
  assert.ok(check(raster, words, scaled).rows.every(row => row.status === 'differs'));
});

test('reports swapped names, a missing mark, and a spurious row', () => {
  const { raster, words, claim } = vertical();
  const compare = prepareCheck(raster, words);
  const [a, b, c] = claim.rows;
  const swapped = compare({ rows: [{ ...a, label: b.label }, { ...b, label: a.label }, c] });
  assert.deepEqual(swapped.rows.map(r => r.status), ['label-differs', 'label-differs', 'match']);
  assert.equal(swapped.rows[0].measuredLabel, a.label);
  assert.equal(compare({ rows: [a, c] }).missing[0].category.label, b.label);
  assert.equal(compare({ rows: [a, c] }).missing.length, 1);
  assert.equal(compare({ rows: [a, { label: 'Unknown', value: b.value }, b, c] }).rows[1].status, 'unreadable');
  assert.equal(compare({ rows: [a, a, b, c] }).rows[0].status, 'unreadable');
  assert.equal(compare({ rows: [a, { ...b, value: Infinity }, c] }).rows[1].reason, 'invalid-value');
  assert.equal(compare({ rows: [a, { ...b, value: '70' as unknown as number }, c] }).rows[1].reason, 'invalid-value');
  assert.equal(compare({ rows: [a, { ...b, label: 'Wrong name' }, c] }).rows[1].status, 'label-differs');
});

test('refuses incomplete and inconsistent value ticks even if other ticks fit', () => {
  const d = vertical();
  assert.equal(check(d.raster, d.words.slice(1), d.claim).reason, 'insufficient-value-ticks');
  d.left(41, '15');
  const result = check(d.raster, d.words, d.claim);
  assert.equal(result.status, 'refused');
  assert.equal(result.reason, 'nonlinear-value-axis');
  assert.ok(result.rows.every(r => r.status === 'unreadable'));
});

test('refuses bars with distinct stacked sections', () => {
  const d = vertical();
  d.fill(49, 46, 69, 80, [182, 80, 31]);
  assert.equal(check(d.raster, d.words, d.claim).reason, 'stacked-or-multiple-series');
});

test('rejects an empty raster and explicit log scales', () => {
  const d = vertical();
  const claim: Claim = d.claim;
  const empty = { ...d.raster, data: new Uint8ClampedArray(0) };
  assert.equal(check(empty, d.words, claim).reason, 'no-plot-frame');
  const logHint: Word = { text: 'Log scale', x0: 70, y0: 2, x1: 122, y1: 12, conf: 90 };
  assert.equal(check(d.raster, [...d.words, logHint], claim).reason, 'logarithmic-axis');
});

test('parses signed, grouped and percent values and rejects malformed numerals', () => {
  assert.deepEqual(parseTick('− 1,234.5'), { value: -1234.5, percent: false });
  assert.deepEqual(parseTick('2 345'), { value: 2345, percent: false });
  assert.deepEqual(parseTick('−.5 ％'), { value: -0.005, percent: true });
  for (const malformed of ['1,2', '10^3', '1e3', '12%z', '1,000 000']) {
    assert.equal(parseTick(malformed), null);
  }
});

test('a full table shifted past a misread category cannot match through its other names', () => {
  const d = vertical();
  const wrongOcr = d.words.map(w => w.text === 'Gamma' ? { ...w, text: 'G' } : w);
  const [a, b, c] = d.claim.rows;
  const shifted = check(d.raster, wrongOcr, { rows: [c, a, b] });
  assert.deepEqual(shifted.rows.map(r => r.status), ['label-differs', 'label-differs', 'label-differs']);
  assert.deepEqual(shifted.rows.map(r => r.measuredLabel), ['Alpha', 'Beta', 'G']);
});

function frameless(outline: boolean, grid: boolean) {
  const width = 440;
  const height = 300;
  const raster: Raster = { width, height, data: new Uint8ClampedArray(width * height * 4).fill(255) };
  const words: Word[] = [
    ...[[35, '90'], [95, '60'], [155, '30'], [215, '0']].map(([y, text]) => ({
      x0: 20, x1: 40, y0: Number(y) - 5, y1: Number(y) + 5, text: String(text), conf: 96,
    })),
  ];
  const rows = [15, 45, 72].map((value, i) => ({ label: String(2021 + i), value }));
  if (grid) for (const y of [35, 95, 155, 215]) for (let x = 52; x <= 392; x++) {
    raster.data.set([229, 230, 232], (y * width + x) * 4);
  }
  for (const [i, row] of rows.entries()) {
    const x = 110 + i * 112;
    const top = 215 - row.value * 2;
    words.push({ x0: x - 18, x1: x + 18, y0: 232, y1: 245, text: row.label, conf: 96 });
    for (let y = top; y < 215; y++) for (let dx = -19; dx <= 19; dx++) {
      if (!outline || y === top || y === 214 || Math.abs(dx) === 19) {
        raster.data.set([212, 229, 248], (y * width + x + dx) * 4);
      }
    }
  }
  return { raster, words, claim: { rows } };
}

test('calibrates light bars from text with no frame and treats year labels as categories', () => {
  const { raster, words, claim } = frameless(false, false);
  const axes = readAxes(raster, words);
  assert.equal(axes.status, 'ok');
  assert.equal(axes.kind, 'vbar');
  assert.deepEqual(axes.value.ticks.map(tick => tick.value), [90, 60, 30, 0]);
  assert.ok(axes.value.uncertainty! > 0);
  const marks = measureMarks(raster, structuredClone(axes));
  assert.equal(marks.length, 3);
  assert.ok(marks.every(mark => mark.point));
  assert.deepEqual(check(raster, words, claim).rows.map(row => row.status), ['match', 'match', 'match']);
});

test('measures outlined bars and ignores an OCR value annotation near the mark', () => {
  const { raster, words, claim } = frameless(true, true);
  words.push({ x0: 212, x1: 232, y0: 105, y1: 115, text: '51', conf: 99 });
  const forged = { rows: claim.rows.map((r, i) => i === 1 ? { ...r, value: 51 } : r) };
  assert.deepEqual(check(raster, words, claim).rows.map(row => row.status), ['match', 'match', 'match']);
  assert.deepEqual(check(raster, words, forged).rows.map(row => row.status), ['match', 'differs', 'match']);
});

test('records a low-confidence outlying value label and refuses a confident contradiction', () => {
  const { raster, words, claim } = frameless(false, false);
  const bad: Word = { x0: 20, x1: 40, y0: 60, y1: 70, text: '70', conf: 26 };
  const axes = readAxes(raster, [...words, bad]);
  assert.equal(axes.status, 'ok');
  assert.deepEqual(axes.value.excludedTicks, [{ text: '70', value: 70, pixel: 65, reason: 'low-confidence-ocr' }]);
  assert.equal(check(raster, [...words, { ...bad, conf: 98 }], claim).reason, 'nonlinear-value-axis');
});
