import type { CheckedRow, RefusalReason } from '../core/types.js';

export interface RefusalMessages {
  refusals: Readonly<Record<RefusalReason, { explanation: string; nextStep: string }>>;
  unknown: { explanation: string; nextStep: string };
}

export const englishRefusals = {
  refusals: {
    'no-plot-frame': {
      explanation: 'The plot area could not be found.',
      nextStep: 'Try an image that shows the whole chart and its axes.',
    },
    'no-readable-text': {
      explanation: 'The chart text could not be read.',
      nextStep: 'Try a sharper image with larger labels.',
    },
    'logarithmic-axis': {
      explanation: 'The value axis uses a logarithmic scale.',
      nextStep: 'Try a chart with a linear scale or ask for the data table.',
    },
    'multiple-value-axes': {
      explanation: 'The chart has more than one value axis.',
      nextStep: 'Try a chart with one value axis.',
    },
    'nonlinear-value-axis': {
      explanation: 'The value labels and tick spacing do not fit a linear scale.',
      nextStep: 'Try an image with a linear value axis or ask for the data table.',
    },
    'insufficient-value-ticks': {
      explanation: 'Too few tick numbers could be read.',
      nextStep: 'Try a sharper image where the axis numbers are visible.',
    },
    'stacked-or-multiple-series': {
      explanation: 'The chart shows stacked marks or more than one set of data.',
      nextStep: 'Try a chart showing one set of data at a time.',
    },
    'unsupported-mark-layout': {
      explanation: 'The arrangement of marks could not be checked.',
      nextStep: 'Try a simple bar chart or a chart with one line.',
    },
    'no-category-ticks': {
      explanation: 'The item labels could not be found along the axis.',
      nextStep: 'Try an image with clearly visible item labels.',
    },
    'uncertain-calibration': {
      explanation: 'The tick numbers could not be lined up with the plot.',
      nextStep: 'Try a sharper image that includes the whole value axis.',
    },
    'uncertain-marks': {
      explanation: 'The positions of the bars or points could not be checked.',
      nextStep: 'Try a sharper image with clearly drawn marks.',
    },
    'clipped-mark': {
      explanation: 'The chart cuts off its data marks.',
      nextStep: 'Try an image that shows the full length of the bars or all the points.',
    },
    'category-count-mismatch': {
      explanation: 'The number of item labels and the number of data marks did not agree.',
      nextStep: 'Try an image with one label for each bar or point.',
    },
  },
  unknown: {
    explanation: 'The chart could not be checked.',
    nextStep: 'Try a clearer image or a different chart.',
  },
} as const satisfies RefusalMessages;

export function describeRefusal(reason: RefusalReason | undefined, messages: RefusalMessages = englishRefusals): string {
  const { explanation, nextStep } = reason ? messages.refusals[reason] : messages.unknown;
  return `${explanation} ${nextStep}`;
}

const rowReasons: Record<Exclude<NonNullable<CheckedRow['reason']>, RefusalReason>, string> = {
  'label-at-different-position': 'The item name did not agree with the label at this position.',
  'unknown-label': 'The item name could not be found on the chart.',
  'ambiguous-label': 'The item name could not be linked to a single label.',
  'invalid-value': 'The reading did not give a usable number.',
  'mixed-percent-units': 'The reading used inconsistent percentage units.',
  'ambiguous-mark': 'More than one mark could belong to this item.',
  'mark-not-visible': 'A mark for this item could not be seen.',
  'uncertain-mark': 'The position of the mark could not be checked.',
  'value-outside-tolerance': 'The reading and the mark on the chart did not agree.',
};

export function describeRow(row: CheckedRow): string {
  const { status, reason } = row;
  if (status === 'match') return 'The reading agreed with the chart.';
  if (reason && Object.hasOwn(englishRefusals.refusals, reason)) {
    return englishRefusals.refusals[reason as RefusalReason].explanation;
  }
  if (reason) return rowReasons[reason as keyof typeof rowReasons];
  if (status === 'differs') return rowReasons['value-outside-tolerance'];
  if (status === 'label-differs') return rowReasons['label-at-different-position'];
  return 'The reading could not be checked against the chart.';
}
