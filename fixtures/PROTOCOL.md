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

## Results

| Version | Hidden set | Wrong pairs accepted | Out of scope refused | Correct rows confirmed | Verdict |
|---|---|---|---|---|---|
| 1 (175fb58, 2026-12-21 04:29 JST) | LibreOffice Calc, gnuplot, Observable Plot, Recharts; 40 supported + 12 not | 0 / 3,931 on the 28 accepted charts | 9 / 12 | 156 / 278 (56%) | missed lines 2 and 3 |
| 2 (93e8d9a, 2026-12-21 05:04 JST) | D3, Billboard.js, Victory, pygal; 40 supported + 12 not | 0 / 6,860 on the 30 accepted charts | 12 / 12 | 203 / 283 (72%) | met all three lines |

The first hidden set is spent and has moved to `fixtures/external`.

Seven percent-axis charts in the second hidden set were flagged as such before the run, so that the harness also tried mixed 90 / 0.9 tables on them. Their values were not changed.

The second hidden set is the reported result. The core is frozen at 93e8d9a. If the core changes in a way that can change a verdict, the number above no longer describes it and a new hidden set is needed.

## Clarified for version 2 (before it was written)

- A percent axis may be claimed as 90 or as 0.9. One table must use one convention for all its rows.
- Value ticks that are unevenly spaced but sit on a straight line are readable, so such a chart is in scope. Two of the three charts that version 1 did not refuse were of this kind or had uneven categories; the score above is not changed by this.
- Categories that are unevenly spaced are in scope and must be reported as such, because equal steps in sound would change the slope.
- A mark that touches the edge of the picture or of a cropped axis is unreadable.
- Version 2 is a second attempt. It gets a new hidden set from tools not used before, the same three lines, and the number of attempts is stated wherever the result is quoted.

## Both readers together

The lines above score the pixel checker when it is given the true table. A visitor gets less, because the AI also has to read the chart correctly. With DePlot (4-bit, WebGPU) supplying the table, measured once on the second hidden set: 128 / 283 points confirmed (45%), 68 wrong rows from the AI, none of them accepted. Of the 40 supported charts, 10 were confirmed in full, 14 in part, and 16 not at all.

On the charts the fixer had seen: 375 / 554 and 147 / 154 confirmed, 120 wrong rows, none accepted.

The second hidden set is now spent for the AI side as well. A change to the AI, its input, the table parser or the OCR needs another hidden set before its result can be called hidden. Earlier rounds of the same kind of number, on other charts: 6 / 130 before the checker was rebuilt.
