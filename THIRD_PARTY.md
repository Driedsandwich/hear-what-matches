# Third-party material

The code in this repository is MIT licensed (see `LICENSE`). It uses or redistributes the material below under its own terms.

| Material | Version or source | License | License text |
|---|---|---|---|
| DePlot weights, **converted by us** to ONNX with symmetric int4 weights and split into 40 MiB files; vocabulary (`pieces.json`) | [google/deplot](https://huggingface.co/google/deplot/tree/6e76d62430da16986be3426bae32301fb9115397), revision `6e76d624` | Apache-2.0 | `licenses/DePlot-LICENSE.txt` |
| ONNX Runtime Web | [onnxruntime-web 1.26.0](https://www.npmjs.com/package/onnxruntime-web/v/1.26.0) | MIT, with third-party notices | `src/app/licenses/onnxruntime-LICENSE.txt`, `src/app/licenses/onnxruntime-ThirdPartyNotices.txt` |
| Eigen, inside ONNX Runtime Web | [pinned source](https://github.com/eigen-mirror/eigen/tree/1d8b82b0740839c0de7f1242a3585e3390ff5f33), [ONNX Runtime patches](https://github.com/microsoft/onnxruntime/tree/v1.26.0/cmake/patches/eigen) | MPL-2.0 | `licenses/Eigen-MPL-2.0.txt` |
| Tesseract.js | 6.0.1 | Apache-2.0 | shipped with the site as `tess/LICENSE.md` |
| Tesseract core, rebuilt by us (`scripts/build-ocr-core.sh`) | `vendor/tesseract-core` | Apache-2.0; bundled libraries under their own terms | `vendor/tesseract-core/LICENSE`, `vendor/tesseract-core/licenses/` |
| English OCR data | [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng) | the npm package states MIT | package page |
| jpeg-js | 0.4.4 | BSD-3-Clause | shipped with the site as `app/licenses/jpeg-js-LICENSE.txt` |
| Atkinson Hyperlegible Next (page font) | [Google Fonts](https://github.com/googlefonts/atkinson-hyperlegible-next) | SIL OFL 1.1 | `src/app/fonts/OFL.txt` |
| Roboto (draws the fixed question given to DePlot) | [googlefonts/roboto-2](https://github.com/googlefonts/roboto-2/tree/38062f4b4a0be4346d07a928408da21602545e9e) | Apache-2.0 | `assets/reader/Roboto-LICENSE.txt` |

Packages used only by the command line, the MCP server, the tests, or the build are listed with exact versions in `package-lock.json`.

## Charts

Every chart in `assets/samples` and `fixtures` was drawn for this project from invented numbers. The scripts and the libraries used are recorded next to the images. No chart was copied from a publication or a website.
