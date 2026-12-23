# Hear What Matches

Turn a picture of a chart into sound, a table, and a short description, and hear only the points that two independent readings agree on.

It is made for blind and low-vision students who are handed a chart as an image. An AI model proposes what the chart says. Separate code measures the picture. A point gets a name, a value, and a tone only when both agree. Every other point is announced as unverified, with the reason, and the AI's number is not shown.

- **Try it:** https://driedsandwich.github.io/hear-what-matches/ (the built-in samples need no download and no sign-in)
- **Video:** https://youtu.be/4ssbiCFV-c0 (2 minutes, with captions and a synthetic voice)

![The app with a sample chart. Four of six points passed the check. Quarter three is selected and shows no verified value.](docs/app.png)

## What it reads

PNG or JPEG images of vertical bar charts, horizontal bar charts, and line charts with one series and a readable linear axis. It refuses charts it cannot measure safely, such as logarithmic axes, stacked bars, and several series. The image stays in the browser.

## How the check works

```text
chart image ─┬─ DePlot (AI) ──────────────► names and values ─┐
             │                                                ├─► agree? ─► tone, table, summary
             └─ axis numbers (OCR) + marks (pixels) ► measures ┘   └─ no ─► "could not verify" + reason
```

1. Code finds the axis, reads its numbers with Tesseract, and fits a straight scale to them. If that fails, the chart is refused before the AI is loaded.
2. [DePlot](https://huggingface.co/google/deplot) reads the chart into a table. We converted it to int4 ONNX so that it runs in the browser with WebGPU, or WebAssembly where WebGPU is missing.
3. Code measures each bar or point in pixels and compares it with the AI's row.

"Verified" means that the two readings agree within the tolerance. It does not mean that the chart itself is true.

## Measured results

The pass line was fixed before measuring. The final test had 52 images from four chart libraries that were not used in development: 40 supported charts with 283 points, and 12 charts that must be refused. **This was the second attempt.** Version 1 missed two of the three lines, so we changed the code and made a new test with new libraries. The full protocol and both results are in [`fixtures/PROTOCOL.md`](fixtures/PROTOCOL.md).

| Final test | Result |
|---|---|
| Points verified and voiced, with the real AI | 128 of 283 (45%) |
| Wrong AI readings that passed the check | 0 of 68 |
| Charts that must be refused, refused | 12 of 12 |

More than half of the points in this test stayed unverified. No blind or low-vision person has tested the tool yet.

## Limits

- One series, one linear axis. Pie charts, stacked bars, several lines, and logarithmic axes are declined.
- Reading a new chart needs a computer-class amount of memory. On an Android phone with 4 GB, the samples and the declined charts worked, but the browser closed the tab while the AI model was loading. The page warns such devices before the download.
- The first new chart downloads about 329 MB of model weights. After that, a chart took 4 to 8 seconds in Chrome with WebGPU on an Apple-silicon Mac, and about 67 seconds without WebGPU.
- The page does not read the title or the unit of an axis from your own image.

## How it was built

This project was made during ForgeHacks in December 2026 by one student working with AI agents. One coordinating agent (Claude) set requirements and tests. Other agents (OpenAI Codex) built the parts separately: the model conversion, the pixel measurement, the test charts, the page, and the MCP server. The agent that wrote the measurement never saw the final test charts, and every delivery was run again before it was merged. The commit history starts after the hackathon opened. Commit messages are in Japanese.

## Run it

Node.js 22 or later.

```sh
npm install
npm run typecheck
npm test
npm run build:site   # writes the static site to dist-site/
```

The site needs the model files in `dist-site/models/int4/`. They are too large for this repository; download the numbered parts from https://driedsandwich.github.io/hear-what-matches/models/int4/ (`encoder.onnx.000` to `.002`, `decoder.onnx.000` to `.005`). Any static file server can then serve `dist-site/`.

## Use the check from a script or another AI agent

The same check runs without a browser. Join the model parts first:

```sh
cat encoder.onnx.* > models/int4/encoder.onnx
cat decoder.onnx.* > models/int4/decoder.onnx
npm run build
export CHART_MODELS_DIR=$PWD/models/int4
export CHART_PIECES_PATH=$PWD/assets/reader/pieces.json
node bin/cli.mjs chart.png          # add --json for structured output
```

For an MCP client, start `node dist/node/stdio.js` with the same two variables. It offers one tool, `chart-check`, which returns the verified rows and the reasons for the rest. An agent that asks for an unverified value gets no number to repeat.

## Project layout

| Folder | Content |
|---|---|
| `src/core` | axis fitting, mark measuring, comparison |
| `src/ocr`, `src/reader` | Tesseract and DePlot in the browser |
| `src/engine` | runs both readings on one image |
| `src/present` | table, summary, and sound plan built from verified rows |
| `src/app` | the page |
| `src/node` | command line and MCP server |
| `fixtures`, `tools`, `benchmark` | test charts, how they were made, and measurements |

## License

MIT. The model, fonts, and libraries keep their own licenses: see [`THIRD_PARTY.md`](THIRD_PARTY.md).
