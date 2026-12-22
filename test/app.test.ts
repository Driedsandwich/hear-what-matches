import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from '@vitest/runner';
import type { CheckResult } from '../src/core/types.js';
import { progressNotice, toChartView, transition } from '../src/app/model.js';
import type { AppState, Notice } from '../src/app/model.js';

const samples = JSON.parse(readFileSync(new URL('../assets/samples/charts.json', import.meta.url), 'utf8')) as
  { id: string; result: CheckResult }[];
const sample = (id: string) => structuredClone(samples.find(entry => entry.id === id)!.result);

test('progress notices retain a row count and discard the unchecked row', () => {
  const notice = progressNotice({ type: 'row', index: 2, row: { label: 'FORBIDDEN_AI', value: 987654321 } });
  assert.deepEqual(notice, { type: 'rows', count: 3 });
  assert.equal(progressNotice({ type: 'fallback', reason: 'FORBIDDEN_AI' }), undefined);
  const reading = transition({ kind: 'empty' }, { type: 'begin' });
  assert.deepEqual(transition(reading, notice!), {
    kind: 'reading', stage: 'ocr', rows: 3, files: new Map(),
  });
});

test('activity transitions from preflight through consent, download, reading and verification', () => {
  const notices: Notice[] = [
    { type: 'begin' }, { type: 'stage', stage: 'preflight' }, { type: 'ask' },
    { type: 'allow' }, { type: 'download', file: 'encoder', received: 80 },
    { type: 'download', file: 'decoder', received: 70 }, { type: 'download', file: 'decoder', received: 5 },
    { type: 'stage', stage: 'ai' }, { type: 'rows', count: 2 }, { type: 'rows', count: 1 },
    { type: 'stage', stage: 'check' },
  ];
  let state: AppState = { kind: 'empty' };
  const states = notices.map(notice => state = transition(state, notice));
  assert.equal(states[2].kind, 'confirm');
  assert.deepEqual(state, { kind: 'reading', stage: 'check', rows: 2, files: new Map([['encoder', 80], ['decoder', 5]]) });
  assert.deepEqual(transition(states[2], { type: 'cancel' }), { kind: 'empty', stopped: true });
  const fault = { type: 'error', message: 'The model could not be loaded.' } as const;
  assert.deepEqual(transition(state, fault), { kind: 'error', message: fault.message });
});

test('result view includes presentation, audio and matched coordinates only', () => {
  const check = sample('m05');
  for (const row of check.rows) {
    row.claimedPoint = { x: 99991, y: 99992 };
    row.measuredValue = 99993;
    if (row.status !== 'match') {
      row.row = { label: 'FORBIDDEN_AI', value: 987654321 };
      // Preserve the category coordinate used by the presentation order.
      row.measuredPoint = { x: row.measuredPoint!.x, y: 99994 };
    }
  }
  const chart = toChartView(check, 'Quarterly results');
  const json = JSON.stringify(chart);
  assert.doesNotMatch(json, /FORBIDDEN_AI|987654321|9999[1-4]|claimedPoint|measuredPoint|measuredValue/);
  assert.deepEqual(chart.presentation.rows.map(row => row.label), ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6']);
  assert.deepEqual(chart.presentation.rows.map(row => row.value), ['1.2', '0.4', null, null, '0.3', '2.1']);
  assert.deepEqual(chart.audio.events.map(event => event.kind), ['tone', 'tone', 'unverified', 'unverified', 'tone', 'tone']);
  assert.deepEqual(chart.marks.map(mark => mark.index), [0, 1, 4, 5]);
  assert.equal(transition({ kind: 'empty' }, { type: 'result', chart }).kind, 'ok');
});

test('the view distinguishes refusal and zero verified points', () => {
  const refused = toChartView(sample('x01'));
  assert.equal(transition({ kind: 'empty' }, { type: 'result', chart: refused }).kind, 'refused');
  assert.match(refused.presentation.summary, /logarithmic scale/);
  const check = sample('m05');
  check.rows.forEach(row => { row.status = 'differs'; });
  const none = toChartView(check);
  assert.equal(transition({ kind: 'empty' }, { type: 'result', chart: none }).kind, 'none-verified');
  assert.equal(none.marks.length, 0);
  assert.ok(none.presentation.rows.every(row => row.value === null));
});
