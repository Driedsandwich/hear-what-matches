export const refusals = [
  { group: 'charts', id: 'x01', file: 'x01.png', kind: 'refusal' },
  { group: 'external', id: 'chartjs-reject-02', file: 'chartjs-reject-02.png', kind: 'refusal' },
];

export const charts = [
  { group: 'charts', id: 'v01', file: 'v01.png', kind: 'vertical bars' },
  { group: 'external', id: 'chartjs-hbar-01', file: 'chartjs-hbar-01.png', kind: 'horizontal bars' },
  { group: 'charts', id: 'h04', file: 'h04.jpg', kind: 'horizontal bars' },
  { group: 'charts', id: 'l03', file: 'l03.png', kind: 'line' },
  { group: 'external', id: 'chartjs-vbar-04', file: 'chartjs-vbar-04.jpg', kind: 'vertical bars, percent' },
  { group: 'external', id: 'calc-l02', file: 'calc-l02.png', kind: 'line, percent' },
  { group: 'external', id: 'chartjs-line-01', file: 'chartjs-line-01.png', kind: 'line' },
  { group: 'external', id: 'echarts-vbar-01', file: 'echarts-vbar-01.png', kind: 'vertical bars' },
];

export const imagePath = ({ group, file }) => `/fixtures/${group}/${file}`;
