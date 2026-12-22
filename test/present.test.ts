import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from '@vitest/runner';
import type { Axes, CheckedRow, CheckResult, Mark, RefusalReason } from '../src/core/types.js';
import { audioForPoint, audioSettings, createPlayer, describeRefusal, englishRefusals, planAudio, presentChart } from '../src/present/index.js';
import type { AudioEvent, PlayerContext } from '../src/present/index.js';

function axes(kind: Axes['kind'], pixels: number[], tickValues = [0, 100], percent = false): Axes {
  return {
    status: 'ok', kind, plot: { x0: 0, y0: 0, x1: 200, y1: 200 }, baseline: null,
    categories: pixels.map((pixel, i) => ({ pixel, label: String.fromCharCode(65 + i) })),
    value: {
      a: kind === 'hbar' ? 1 : -1,
      b: kind === 'hbar' ? 0 : 100,
      percent,
      ticks: tickValues.map(value => ({ value, pixel: kind === 'hbar' ? value : 100 - value, text: String(value) })),
    },
  };
}

function checked(axis: Axes, index: number, value: number, status: CheckedRow['status'] = 'match', axisValue = value): CheckedRow {
  const { label, pixel } = axis.categories[index];
  const projected = (axisValue - axis.value.b) / axis.value.a;
  const point = axis.kind === 'hbar' ? { x: projected, y: pixel } : { x: pixel, y: projected };
  return {
    index, row: { label: label ?? '', value }, status, measuredLabel: label,
    claimedPoint: point, measuredPoint: point, measuredValue: axisValue,
  };
}

function ok(axes: Axes, rows: CheckedRow[], missing: Mark[] = []): CheckResult {
  return { status: 'ok', axes, rows, missing };
}

function frequency(event: AudioEvent): number {
  assert.ok(event.kind === 'tone');
  return event.frequencyHz;
}

test('keeps all unverified values out of the table, summary and pitch plan', () => {
  const axis = axes('line', [10, 30, 50, 70, 90, 110, 130]);
  const verified = [checked(axis, 0, 10), checked(axis, 5, 40), checked(axis, 6, 60)];
  const input = (unverified: number) => ok(axis, [
    verified[0],
    checked(axis, 1, unverified, 'differs'),
    checked(axis, 3, unverified, 'label-differs'),
    checked(axis, 4, unverified, 'unreadable'),
    ...verified.slice(1),
  ], [{ category: axis.categories[2], point: { x: 50, y: 35 }, value: unverified }]);
  const result = input(987654);
  const presentation = presentChart(result, '  Example trend  ');
  assert.deepEqual(presentation, presentChart(input(-654321), 'Example trend'));
  assert.equal(presentation.title, 'Example trend');
  assert.deepEqual(presentation.rows.map(row => row.label), ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  assert.deepEqual(presentation.rows.map(row => row.value), ['10', null, null, null, null, '40', '60']);
  assert.deepEqual(presentation.rows.slice(1, 5).map(row => row.verification),
    ['Could not verify', 'Not read by the AI', 'Could not verify', 'Could not verify']);
  assert.ok(presentation.rows.every(row => row.explanation.length > 0));
  assert.equal(presentation.summary,
    'Verified 3 of 7 points. Highest verified value: 60 at G. Lowest verified value: 10 at A. The 4 unverified points may be higher or lower. Verified values rose from the point at F to the point at G.');
  const plan = planAudio(result);
  assert.deepEqual(plan, planAudio(input(-654321)));
  assert.deepEqual(plan.events.map(event => event.kind),
    ['tone', 'unverified', 'unverified', 'unverified', 'unverified', 'tone', 'tone']);
  for (const event of plan.events.slice(1, 5)) assert.ok(!('frequencyHz' in event));
  assert.deepEqual(audioForPoint(plan, 4), { ...plan.events[4], at: 0 });
  assert.equal(audioForPoint(plan, -1), undefined);
});

test('does not infer a line trend across an axis item with no visible mark', () => {
  const axis = axes('line', [10, 35, 60]);
  const result = ok(axis, [checked(axis, 0, 20), checked(axis, 2, 60)]);
  assert.equal(presentChart(result).summary, 'Verified 2 of 2 points. Highest verified value: 60 at C. Lowest verified value: 20 at A.');
});

test('a refused chart has one unpitched cue and no individual point audio', () => {
  const axis = axes('vbar', [10, 30]);
  const result: CheckResult = {
    status: 'refused', reason: 'logarithmic-axis', axes: null,
    rows: [checked(axis, 0, 234), checked(axis, 1, 567)], missing: [],
  };
  const presentation = presentChart(result);
  // Even if a refused result carries rows, none of them is shown.
  assert.deepEqual(presentation.rows, []);
  assert.equal(presentation.summary,
    'The value axis uses a logarithmic scale. Try a chart with a linear scale or ask for the data table.');
  const plan = planAudio(result);
  assert.deepEqual(plan.events, [{ kind: 'unverified', at: 0, duration: audioSettings.cue.duration, pan: 0 }]);
  assert.equal(audioForPoint(plan, 0), undefined);
});

test('all 13 refusal reasons have a distinct English explanation and next step', () => {
  const reasons = [
    'no-plot-frame', 'no-readable-text', 'logarithmic-axis', 'multiple-value-axes', 'nonlinear-value-axis',
    'insufficient-value-ticks', 'stacked-or-multiple-series', 'unsupported-mark-layout', 'no-category-ticks',
    'uncertain-calibration', 'uncertain-marks', 'clipped-mark', 'category-count-mismatch',
  ] as const satisfies readonly RefusalReason[];
  assert.deepEqual(Object.keys(englishRefusals.refusals).sort(), [...reasons].sort());
  const descriptions = reasons.map(reason => {
    const { explanation, nextStep } = englishRefusals.refusals[reason];
    assert.match(explanation, /^.+\.$/);
    assert.match(nextStep, /^Try .+\.$/);
    return describeRefusal(reason);
  });
  assert.equal(new Set(descriptions).size, 13);
});

test('formats fractions as percentages at tick precision and uses the checked percent unit', () => {
  const axis = axes('hbar', [10, 30, 50], [0, 0.25, 0.5, 0.75, 1], true);
  const result = ok(axis, [checked(axis, 0, 0.12649), checked(axis, 1, 25, 'match', 0.25), checked(axis, 2, 0)]);
  assert.deepEqual(presentChart(result).rows.map(row => row.value), ['12.6%', '25%', '0%']);
  const native = ok(axis, [checked(axis, 1, 0.25)]);
  assert.equal(frequency(planAudio(result).events[1]), frequency(planAudio(native).events[0]));
  const finerAxis = axes('line', [10], [0.124, 0.125, 0.126], true);
  assert.equal(presentChart(ok(finerAxis, [checked(finerAxis, 0, 0.12561)])).rows[0].value, '12.561%');
});

test('uses logarithmic pitch across the tick range, independently of data extremes', () => {
  const axis = axes('vbar', [10, 30, 50, 70, 90], [-50, 0, 50]);
  const plan = planAudio(ok(axis, [-65, -50, 0, 50, 65].map((value, i) => checked(axis, i, value))));
  const { minFrequencyHz, maxFrequencyHz } = audioSettings;
  assert.deepEqual(plan.events.map(frequency),
    [minFrequencyHz, minFrequencyHz, Math.sqrt(minFrequencyHz * maxFrequencyHz), maxFrequencyHz, maxFrequencyHz]);
  const one = planAudio(ok(axis, [checked(axis, 2, 0)]));
  assert.equal(frequency(one.events[0]), frequency(plan.events[2]));
  const wider = axes('vbar', [10], [-100, 100]);
  assert.notEqual(frequency(planAudio(ok(wider, [checked(wider, 0, 50)])).events[0]), frequency(plan.events[3]));
});

test('plays in visual order and preserves unequal category intervals', () => {
  const axis = axes('line', [10, 30, 130]);
  const rows = [checked(axis, 2, 75), checked(axis, 0, 25), checked(axis, 1, 50)];
  assert.deepEqual(planAudio(ok(axis, rows)).events.map(event => event.at), [0, 0.32, 0.64]);
  const result = ok({ ...axis, unevenCategories: true }, rows);
  const [a, b, c] = planAudio(result).events;
  assert.deepEqual(presentChart(result).rows.map(row => row.label), ['A', 'B', 'C']);
  assert.deepEqual([a.pan, b.pan, c.pan], [-audioSettings.maxPan, 0, audioSettings.maxPan]);
  assert.ok(audioSettings.maxPan > 0 && audioSettings.maxPan < 1); // At 1, one ear alone hears nothing.
  assert.ok(frequency(a) < frequency(b) && frequency(b) < frequency(c));
  assert.ok(Math.abs(b.at - a.at - audioSettings.minStepDuration) < 1e-12);
  assert.ok(Math.abs((c.at - b.at) / (b.at - a.at) - 5) < 1e-12);
});

function fakeAudio(resume?: Promise<void>) {
  const sources: {
    kind: 'tone' | 'unverified'; starts: number[]; stops: (number | undefined)[]; disconnects: number;
  }[] = [];
  const parameter = { setValueAtTime() {}, linearRampToValueAtTime() {} };
  const node = { connect() {}, disconnect() {} };
  function source(kind: 'tone' | 'unverified') {
    const record: typeof sources[number] = { kind, starts: [], stops: [], disconnects: 0 };
    sources.push(record);
    return {
      ...node, frequency: parameter,
      start: (at: number) => record.starts.push(at),
      stop: (at?: number) => record.stops.push(at),
      disconnect: () => record.disconnects++,
    };
  }
  const context = {
    destination: node, currentTime: 5, state: resume ? 'suspended' : 'running', sampleRate: 8000,
    resume: () => resume,
    createGain: () => ({ ...node, gain: parameter }),
    createStereoPanner: () => ({ ...node, pan: parameter }),
    createOscillator: () => source('tone'),
    createBufferSource: () => source('unverified'),
    createBuffer: (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
  };
  return { sources, context: context as unknown as PlayerContext };
}

test('creates Web Audio only on demand and replaces or stops scheduled playback', async () => {
  const axis = axes('vbar', [10, 30]);
  const plan = planAudio(ok(axis, [checked(axis, 0, 25), checked(axis, 1, 50, 'differs')]));
  const fake = fakeAudio();
  let created = 0;
  const player = createPlayer(plan, () => { created++; return fake.context; });
  player.stop();
  await player.playPoint(20);
  assert.equal(created, 0);
  assert.equal(fake.sources.length, 0);

  await player.playPoint(1);
  assert.equal(created, 1);
  assert.deepEqual(fake.sources.map(source => source.kind), ['unverified']);
  assert.deepEqual(fake.sources[0].starts, [5.01]);

  await player.play();
  assert.equal(created, 1);
  assert.deepEqual(fake.sources.map(source => source.kind), ['unverified', 'tone', 'unverified']);
  assert.equal(fake.sources[0].disconnects, 1);
  assert.deepEqual(fake.sources.slice(1).map(source => source.starts), [[5.01], [5.01 + audioSettings.stepDuration]]);
  player.stop();
  assert.ok(fake.sources.every(source => source.stops.length === 2 && source.disconnects === 1));
});

test('stop cancels a play request while the audio context is resuming', async () => {
  let finishResume!: () => void;
  const fake = fakeAudio(new Promise<void>(resolve => { finishResume = resolve; }));
  const result: CheckResult = { status: 'refused', axes: null, rows: [], missing: [] };
  const player = createPlayer(planAudio(result), () => fake.context);
  const pending = player.play();
  player.stop();
  finishResume();
  await pending;
  assert.equal(fake.sources.length, 0);
  await player.play();
  assert.deepEqual(fake.sources.map(source => source.kind), ['unverified']);
});

test('sample JSON matches a fresh script run and covers the five example cases', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'chart-samples-'));
  try {
    const path = join(directory, 'charts.json');
    const script = fileURLToPath(new URL('../scripts/build-samples.ts', import.meta.url));
    await promisify(execFile)(process.execPath, ['--import', 'tsx', script, path], { timeout: 110_000 });
    const stored = await readFile(new URL('../assets/samples/charts.json', import.meta.url), 'utf8');
    assert.equal(await readFile(path, 'utf8'), stored);
    const samples: { id: string; image: string; result: CheckResult }[] = JSON.parse(stored);
    for (const sample of samples) assert.ok(!('title' in sample));
    const cases = samples.map(({ result }) => {
      if (result.status === 'refused') return 'refused';
      const checked = result.rows.filter(row => row.status === 'match').length;
      assert.ok(checked > 0);
      return checked === result.rows.length && !result.missing.length ? result.axes?.kind : 'partial';
    });
    assert.deepEqual(cases, ['vbar', 'hbar', 'line', 'partial', 'refused']);
    for (const sample of samples) {
      const presentation = presentChart(sample.result);
      if (sample.result.status === 'refused') assert.deepEqual([sample.result.rows, presentation.rows], [[], []]);
      if (sample.result.status === 'ok') assert.equal(planAudio(sample.result).events.length, presentation.rows.length);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('says bar extremes with the value and the item', () => {
  const axis = axes('vbar', [0, 50, 100]);
  const result = ok(axis, [checked(axis, 0, 20), checked(axis, 1, 80), checked(axis, 2, 50)]);
  assert.equal(presentChart(result).summary, 'Verified 3 of 3 points. Highest verified value: 80 for B. Lowest verified value: 20 for A.');
});

test('shows the name read from the image, not the AI name, for rows that were not verified', () => {
  const axis = axes('vbar', [10, 50, 90]);
  const differs = { ...checked(axis, 1, 70, 'differs'), row: { label: 'AI-only name', value: 70 } };
  const unnamed = { ...checked(axis, 2, 40, 'unreadable'), row: { label: 'Another AI name', value: 40 }, measuredLabel: null };
  const presentation = presentChart(ok(axis, [checked(axis, 0, 20), differs, unnamed]));
  assert.deepEqual(presentation.rows.map(row => row.label), ['A', 'B', 'Item 3']);
  assert.ok(!JSON.stringify(presentation).includes('AI'));
});

test('a chart with no verified point says why and plays one cue', () => {
  const axis = axes('hbar', [10, 50, 90]);
  const result = ok(axis, [0, 1, 2].map(i => checked(axis, i, 30 + i, 'differs')));
  const presentation = presentChart(result);
  assert.match(presentation.summary, /^None of the 3 points could be checked against the chart\. Most often: .+ Try a sharper image, or try another chart\.$/);
  assert.ok(presentation.rows.every(row => row.value === null));
  const plan = planAudio(result);
  assert.equal(plan.status, 'none-verified');
  assert.deepEqual(plan.events.map(event => event.kind), ['unverified']);
  assert.equal(audioForPoint(plan, 0), undefined);
});

test('a stroke that OCR read beside a name is not shown', () => {
  const axis = axes('vbar', [10, 30, 50]);
  const names = ['| Lentils', 'Rice_', '|'];
  const rows = names.map((name, i) => ({ ...checked(axis, i, 40, 'differs'), measuredLabel: name }));
  const chart = presentChart({ status: 'ok', reason: null, axes: axis, rows, missing: [], ocrText: '' } as unknown as CheckResult);
  assert.deepEqual(chart.rows.map(row => row.label), ['Lentils', 'Rice', 'Item 3']);
});
