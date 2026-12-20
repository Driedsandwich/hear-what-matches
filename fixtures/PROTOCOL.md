# How the checker is judged

Written on 2026-12-21 before the axis code was rebuilt and before the second hidden set existed.

- `fixtures/charts` (29 images, matplotlib) and `fixtures/external` (64 images, Chart.js, Vega-Lite, ECharts, Plotly.js) may be looked at while fixing the code. Half of `fixtures/external` was a held-out set; it was scored once before and once after the first fix and is now spent.
- `fixtures/hidden` is drawn with tools that appear in neither folder. The person or agent changing the checker does not see it. It is scored once per finished version, and only the totals are read before the version is fixed.
- A refused chart cannot accept a wrong row, so wrong rows accepted are always reported next to the number of charts that were accepted, and counted on those charts alone.

The checker goes into the product as designed when, on the hidden set:

1. wrong label-value pairs accepted: 0;
2. charts outside the scope refused: all;
3. correct rows confirmed: at least 60% of all rows in supported charts, with refused charts counted as misses.

If 3 is missed, the promise of the product changes and that is decided before any screen is built on it.
