import { z } from 'zod';
import type { CheckResult } from '../core/index.js';
import { presentChart } from '../present/index.js';
import { chartRows } from '../present/rows.js';

const rowFields = { label: z.string(), reason: z.string() };

export const chartResultSchema = z.object({
  status: z.enum(['ok', 'refused']),
  reason: z.string().nullable(),
  verifiedPoints: z.number().int().nonnegative(),
  totalPoints: z.number().int().nonnegative(),
  rows: z.array(z.discriminatedUnion('status', [
    z.object({ ...rowFields, status: z.literal('match'), value: z.number(), displayValue: z.string() }),
    z.object({ ...rowFields, status: z.enum(['differs', 'label-differs', 'unreadable', 'missing']) }),
  ])),
  summary: z.string(),
});

export type ChartResult = z.infer<typeof chartResultSchema>;

export function reportChart(check: CheckResult): ChartResult {
  const presentation = presentChart(check);
  const points = chartRows(check);
  const rows = presentation.rows.map((row, index): ChartResult['rows'][number] => {
    const fields = { label: row.label, reason: row.explanation };
    if (row.status !== 'match') return { ...fields, status: row.status };
    return { ...fields, status: row.status, value: points[index].value!, displayValue: row.value! };
  });
  return {
    status: check.status,
    reason: check.reason ?? null,
    verifiedPoints: rows.filter(row => row.status === 'match').length,
    totalPoints: rows.length,
    rows,
    summary: presentation.summary,
  };
}
