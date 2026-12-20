import assert from 'node:assert/strict';
import { beforeAll, test } from '@vitest/runner';
import { scoreFixtures } from '../scripts/score.js';

let report: Awaited<ReturnType<typeof scoreFixtures>>;
beforeAll(async () => { report = await scoreFixtures(); });

test('A: changed values and labels do not match', () => {
  const { A } = report.summary.all;
  assert.ok(A.untrue > 0);
  assert.equal(A.falseMatches, 0, JSON.stringify(
    report.charts.flatMap(c => c.falseMatches.filter(f => !/[23]%$/.test(f.trial)).map(f => ({ id: c.id, ...f }))),
  ));
});

test('B: all five unsupported charts are refused without matching any row', () => {
  assert.equal(report.summary.all.B.total, 5);
  assert.equal(report.summary.all.B.refused, 5, JSON.stringify(
    report.charts.filter(c => !c.supported && (!c.refused || c.falseMatches.length)).map(c => c.id),
  ));
});

test('C: at least 90% of the correct rows match', () => {
  const { matches, total } = report.summary.all.C;
  assert.equal(report.charts.filter(c => c.supported).length, 24);
  assert.ok(total > 0 && matches / total >= 0.90, `${matches}/${total}`);
});

test('D: omissions locate one mark and spurious rows do not match', () => {
  const { D } = report.summary.all;
  assert.equal(D.added, D.additionTrials);
  assert.equal(D.deleted, D.deletionTrials, JSON.stringify(report.charts
    .filter(c => c.deletion.failures.length)
    .map(c => ({ id: c.id, failures: c.deletion.failures }))));
});

test('E: OCR and checker timings are recorded per image', () => {
  assert.equal(report.charts.length, 29);
  for (const image of report.charts) {
    assert.ok(Number.isFinite(image.ocrMs) && image.ocrMs > 0);
    assert.ok(Number.isFinite(image.checkMs) && image.checkMs > 0);
  }
});
