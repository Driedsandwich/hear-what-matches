// Imported into the browser after loading the drawing libraries.
const numberText = (d, n) => {
  if (d.format === 'percent') return `${Math.round(n * 100)}%`;
  if (d.format === 'group') return n.toLocaleString('en-US');
  return String(n);
};

function chartjs(d) {
  const canvas = document.createElement('canvas');
  document.querySelector('#figure').append(canvas);
  canvas.width = d.width;
  canvas.height = d.height;
  const horizontal = d.kind === 'hbar';
  const line = d.kind === 'line' || d.reject === 'dual-axis' || d.reject === 'log';
  const scatter = d.reject === 'scatter';
  const pie = d.reject === 'pie';
  const valueAxis = horizontal ? 'x' : 'y';
  const categoryAxis = horizontal ? 'y' : 'x';
  const twoSeries = ['grouped', 'stacked', 'dual-axis'].includes(d.reject);
  const stacked = d.reject === 'stacked';
  const dataset = { label: twoSeries ? 'Morning' : d.unit, data: scatter ?
    d.values.map((y, i) => ({ x: [2, 8, 5, 15, 11][i], y })) : d.values };
  if (pie) dataset.backgroundColor = ['#36a2eb', '#ff6384', '#ffcd56', '#4bc0c0', '#9966ff'];
  const datasets = [dataset];
  if (twoSeries) datasets.push({
    label: 'Afternoon', data: [10, 26, 15, 6, 16],
    ...(d.reject === 'dual-axis' ? { data: [100, 260, 150, 60, 160], yAxisID: 'y2' } : {}),
  });
  const scales = pie ? {} : {
    [valueAxis]: {
      type: d.reject === 'log' ? 'logarithmic' : 'linear',
      ...(d.reject === 'log' ? { min: 1, max: 100 } : { min: d.min, max: d.max }),
      stacked,
      ticks: { display: d.reject !== 'hidden-ticks', stepSize: d.step, callback: v => numberText(d, v) },
      grid: d.noGrid ? { display: false } : {},
    },
    [categoryAxis]: { stacked, grid: d.noGrid ? { display: false } : {} },
    ...(d.reject === 'dual-axis' ? { y2: { position: 'right', grid: { drawOnChartArea: false } } } : {}),
  };
  new Chart(canvas, {
    type: pie ? 'pie' : scatter ? 'scatter' : line ? 'line' : 'bar',
    data: { labels: d.labels, datasets },
    options: {
      responsive: false, animation: false, indexAxis: horizontal ? 'y' : 'x',
      plugins: { title: { display: true, text: d.title }, legend: { display: pie || twoSeries } },
      scales,
      layout: { padding: d.border ? 8 : 2 },
    },
    plugins: [{
      id: 'fixtureDecorations',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea: area } = chart;
        ctx.save();
        if (d.border) {
          ctx.strokeStyle = '#777';
          ctx.strokeRect(area.left, area.top, area.width, area.height);
        }
        if (d.valuesOnBars && !d.reject && !line) {
          ctx.fillStyle = '#333';
          ctx.font = '12px sans-serif';
          ctx.textAlign = horizontal ? 'left' : 'center';
          chart.getDatasetMeta(0).data.forEach(({ x, y, base }, i) => {
            ctx.textAlign = horizontal ? (x >= base ? 'left' : 'right') : 'center';
            ctx.fillText(numberText(d, d.values[i]), x + (horizontal ? (x >= base ? 4 : -4) : 0),
              y + (horizontal ? 4 : (y <= base ? -4 : 13)));
          });
        }
        ctx.restore();
      },
    }],
  });
}

async function renderVega(d) {
  const horizontal = d.kind === 'hbar';
  const rows = d.labels.map((name, i) => ({
    name, value: d.values[i], x: [2, 8, 5, 15, 11][i], second: [100, 260, 150, 60, 160][i],
    series: 'Morning',
  }));
  const stacked = d.reject === 'stacked';
  if (stacked) rows.push(...rows.map((r, i) => ({ ...r, series: 'Afternoon', value: [10, 26, 15, 6, 9][i] })));
  const category = { field: 'name', type: 'ordinal', sort: d.labels, axis: { title: null, labelAngle: 0 } };
  const values = { field: 'value', type: 'quantitative', scale: { domain: [d.min, d.max], nice: false },
    axis: { title: d.unit, values: d.ticks, labels: d.reject !== 'hidden-ticks',
      ...(d.noGrid ? { grid: false } : {}),
      ...(d.format ? { format: d.format === 'percent' ? '.0%' : ',d' } : {}) } };
  const encoding = horizontal ? { x: values, y: category } : { x: category, y: values };
  const line = d.kind === 'line' || d.reject === 'dual-axis';
  const spec = {
    width: d.width, height: d.height, autosize: { type: 'fit', contains: 'padding' },
    padding: 12, title: d.title, data: { values: rows },
    ...(d.noGrid || d.border ? { config: { view: { stroke: d.border ? '#888' : null } } } : {}),
  };
  if (stacked) {
    spec.mark = 'bar';
    spec.encoding = { ...encoding, color: { field: 'series', type: 'nominal' } };
  } else if (d.reject === 'scatter') {
    spec.mark = 'point';
    spec.encoding = { x: { field: 'x', type: 'quantitative' }, y: values };
  } else if (d.reject === 'dual-axis') {
    spec.layer = [
      { mark: { type: 'line', color: '#4c78a8' }, encoding },
      { mark: { type: 'line', color: '#e45756' }, encoding: {
        x: category, y: { field: 'second', type: 'quantitative', axis: { orient: 'right', title: 'Area' } },
      } },
    ];
    spec.resolve = { scale: { y: 'independent' } };
  } else if (d.valuesOnBars && !line) {
    spec.layer = [
      { mark: 'bar', encoding },
      { mark: horizontal ? { type: 'text', dx: 4, align: 'left' } : { type: 'text', dy: -7 },
        encoding: { ...encoding, text: { field: 'value', type: 'quantitative',
          ...(d.format ? { format: d.format === 'percent' ? '.0%' : ',d' } : {}) } } },
    ];
  } else {
    spec.mark = line ? 'line' : 'bar';
    spec.encoding = encoding;
  }
  const view = new window.vega.View(window.vega.parse(vegaLite.compile(spec).spec), { renderer: 'svg' });
  await view.initialize('#figure').runAsync();
}

function renderECharts(d) {
  const horizontal = d.kind === 'hbar';
  const line = d.kind === 'line';
  const pie = d.reject === 'pie';
  const category = { type: 'category', data: d.labels, axisLabel: { interval: 0 } };
  if (horizontal) category.inverse = true;
  const axis = {
    type: 'value', min: d.min, max: d.max, interval: d.step, name: d.unit,
    axisLabel: { show: d.reject !== 'hidden-ticks', formatter: v => numberText(d, v) },
    ...(d.noGrid ? { splitLine: { show: false } } : {}),
  };
  const stacked = d.reject === 'stacked';
  const twoSeries = stacked || d.reject === 'grouped';
  const series = [{
    name: twoSeries ? 'Morning' : d.unit,
    type: pie ? 'pie' : line ? 'line' : 'bar',
    data: pie ? d.values.map((value, i) => ({ name: d.labels[i], value })) : d.values,
    ...(stacked ? { stack: 'Total' } : {}),
    label: d.valuesOnBars && !line && !d.reject ? {
      show: true, position: horizontal ? 'right' : 'top', formatter: p => numberText(d, p.value),
    } : {},
  }];
  if (twoSeries) series.push({
    name: 'Afternoon', type: 'bar', data: [10, 26, 15, 6, 9], ...(stacked ? { stack: 'Total' } : {}),
  });
  const engine = window.echarts.init(document.querySelector('#figure'), null, { renderer: 'svg' });
  engine.setOption({
    animation: false, title: { text: d.title }, series,
    ...(twoSeries ? { legend: { right: 10 } } : {}),
    ...(pie ? {} : {
      xAxis: horizontal ? axis : category, yAxis: horizontal ? category : axis,
      grid: { containLabel: true, ...(horizontal ? { right: 70 } : {}),
        ...(d.border ? { show: true, borderColor: '#888' } : {}) },
    }),
  });
}

async function plotly(d) {
  const horizontal = d.kind === 'hbar';
  const line = d.kind === 'line' || ['log', 'dual-axis', 'scatter'].includes(d.reject);
  const pie = d.reject === 'pie';
  const category = { type: 'category', automargin: true,
    ...(d.border ? { showline: true, mirror: true, ticks: 'outside', linecolor: '#777' } : {}) };
  const value = {
    title: { text: d.unit }, automargin: true,
    ...(d.reject === 'log' ? { type: 'log' } : {
      range: [d.min, d.max], tickvals: d.ticks, ticktext: d.ticks.map(v => numberText(d, v)),
    }),
    ...(d.noGrid ? { showgrid: false } : {}),
    ...(d.border ? { showline: true, mirror: true, ticks: 'outside', linecolor: '#777' } : {}),
  };
  const series = pie ? [{ type: 'pie', labels: d.labels, values: d.values }] : [{
    type: line ? 'scatter' : 'bar',
    x: horizontal ? d.values : d.reject === 'scatter' ? [2, 8, 5, 15, 11] : d.labels,
    y: horizontal ? d.labels : d.values,
    ...(horizontal ? { orientation: 'h' } : {}),
    ...(line ? { mode: d.reject === 'scatter' ? 'markers' : 'lines+markers' } : {}),
    ...(d.valuesOnBars && !line ? { text: d.values.map(v => numberText(d, v)), textposition: 'auto' } : {}),
    ...(d.reject === 'dual-axis' ? { name: 'Morning' } : {}),
  }];
  if (d.reject === 'dual-axis') series.push({
    type: 'scatter', mode: 'lines+markers', x: d.labels, y: [100, 260, 150, 60, 160], yaxis: 'y2', name: 'Afternoon',
  });
  await Plotly.newPlot('figure', series, {
    width: d.width, height: d.height, title: { text: d.title },
    margin: { l: 66, r: 66, t: 64, b: 54 },
    ...(pie ? {} : {
      xaxis: horizontal ? value : d.reject === 'scatter' ? {} : category,
      yaxis: horizontal ? { ...category, autorange: 'reversed' } : value,
      ...(d.reject === 'dual-axis' ? {
        yaxis2: { overlaying: 'y', side: 'right', title: { text: 'Area' } }, legend: { orientation: 'h', y: 1.12 },
      } : {}),
    }),
  }, { staticPlot: true, displayModeBar: false });
}

export async function render(d) {
  const figure = document.querySelector('#figure');
  figure.style.width = `${d.width}px`;
  figure.style.height = `${d.height}px`;
  await { chartjs, vega: renderVega, echarts: renderECharts, plotly }[d.tool](d);
  await document.fonts.ready;
}
