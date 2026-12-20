import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { cases, tools } from './cases.mjs';

const target = new URL('../../fixtures/external/', import.meta.url);
const libraries = {
  chartjs: ['chart.js/dist/chart.umd.js'],
  vega: ['vega/build/vega.min.js', 'vega-lite/build/vega-lite.min.js'],
  echarts: ['echarts/dist/echarts.min.js'],
  plotly: ['plotly.js-dist-min/plotly.min.js'],
};
const module = await readFile(new URL('render.mjs', import.meta.url), 'utf8');
const browser = await chromium.launch({
  ...(process.env.FIXTURE_CHROMIUM ? { executablePath: process.env.FIXTURE_CHROMIUM } : {}),
});
const truth = [];
try {
  const probe = await browser.newPage();
  const hasText = await probe.evaluate(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    context.font = '16px sans-serif';
    context.fillText('Chart 123', 0, 24);
    return context.getImageData(0, 0, 80, 30).data.some(byte => byte !== 0);
  });
  await probe.close();
  if (!hasText) throw new Error('Chromium needs an installed sans-serif font to render the chart labels.');
  await mkdir(target, { recursive: true });
  for (const tool of tools) {
    for (const dpi of [1, 2]) {
      const page = await browser.newPage({ viewport: { width: 950, height: 650 }, deviceScaleFactor: dpi });
      await page.setContent('<style>body{margin:0;background:white}#figure{overflow:hidden}</style><div id="figure"></div>');
      for (const file of libraries[tool]) {
        await page.addScriptTag({ path: fileURLToPath(new URL(`node_modules/${file}`, import.meta.url)) });
      }
      await page.addScriptTag({ content: module.replace('export async function render', 'window.render = async function render') });
      for (const d of cases.filter(c => c.tool === tool && c.dpi === dpi)) {
        const ticks = Array.from({ length: Math.round((d.max - d.min) / d.step) + 1 },
          (_, i) => Number((d.min + d.step * i).toFixed(8)));
        await page.evaluate(async spec => {
          const figure = document.querySelector('#figure');
          figure.replaceWith(Object.assign(document.createElement('div'), { id: 'figure' }));
          await window.render(spec);
        }, { ...d, ticks });
        const image = page.locator('#figure');
        await image.screenshot({
          path: fileURLToPath(new URL(d.file, target)),
          ...(d.jpeg ? { type: 'jpeg', quality: 84 } : { type: 'png' }),
          animations: 'disabled',
        });
        const common = { id: d.id, file: d.file, tool, split: d.split, in_scope: !d.reject };
        truth.push(d.reject ? { ...common, why: d.why } : {
          ...common, kind: d.kind, title: d.title, value_label: d.unit,
          size: [d.width * dpi, d.height * dpi],
          ticks: ticks.map(value => ({ value })),
          points: d.labels.map((label, i) => ({ label, value: d.values[i] })),
        });
      }
      await page.close();
    }
  }
  truth.sort((a, b) => a.id.localeCompare(b.id));
  await writeFile(new URL('truth.json', target), JSON.stringify(truth, null, 2) + '\n');
  console.log(`Rendered ${truth.length} charts with Chromium ${browser.version()}`);
} finally {
  await browser.close();
}
