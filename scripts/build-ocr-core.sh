#!/usr/bin/env bash
# Rebuild the vendored OCR runtime with Emscripten 3.1.69, CMake, and Ninja.
set -euo pipefail

project="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
cd "$scratch"
mkdir -p third_party/{leptonica,tesseract} javascript/src

leptonica_rev=4af068b56a9674da915debea4ed7e1b9885b17e8
tesseract_rev=5a21eebeacd77dd181eec17317de7e3a20b7b9fb
core_rev=v6.1.2
curl -fsSL "https://codeload.github.com/DanBloomberg/leptonica/tar.gz/$leptonica_rev" |
  tar -xz --strip-components=1 -C third_party/leptonica
curl -fsSL "https://codeload.github.com/Balearica/tesseract/tar.gz/$tesseract_rev" |
  tar -xz --strip-components=1 -C third_party/tesseract
for path in javascript/src/wrapper.cpp javascript/src/glue.cpp javascript/glue.js javascript/anterior.js; do
  curl -fsSL "https://raw.githubusercontent.com/naptha/tesseract.js-core/$core_rev/$path" -o "$path"
done

# Remove link-time dependencies on extra image codecs and PDF font resources.
# The application worker supplies BMP bytes and requests text and text boxes.
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'third_party/tesseract/CMakeLists.txt';
let source = readFileSync(file, 'utf8');
const dependencies = /^target_link_libraries +\(libtesseract PUBLIC\n  \$\{CMAKE_PREFIX_PATH\}\/lib\/libgif\.a[\s\S]*?^\)\n/m;
if (!dependencies.test(source)) throw new Error('Unexpected upstream link directives');
source = source.replace(dependencies, '');
const obsolete = /--embed-file|AGGRESSIVE_VARIABLE_ELIMINATION|DEMANGLE_SUPPORT|--memory-init-file/;
source = source.split('\n').filter(line => !obsolete.test(line)).join('\n');
source = source.replace('-s ALLOW_MEMORY_GROWTH=1', '-s ALLOW_MEMORY_GROWTH=1 -s MALLOC=emmalloc');
source = source.replace('-s ERROR_ON_UNDEFINED_SYMBOLS=0', '-s ERROR_ON_UNDEFINED_SYMBOLS=1');
writeFileSync(file, source);

const legacy = 'ClearAdaptiveClassifier|GetOsdText|DetectOS|print_scores';
const cpp = new RegExp(`^[^\\n]*emscripten_bind_\\w+_(?:${legacy})_\\d+\\([^\\n]*\\{\\n[^}]*^}\\n`, 'gm');
const js = new RegExp(`^\\w+\\.prototype\\['(?:${legacy})'\\] = [^\\n]*\\n[\\s\\S]*?^};+\\n`, 'gm');
for (const [path, declaration] of [['javascript/src/glue.cpp', cpp], ['javascript/glue.js', js]]) {
  const glue = readFileSync(path, 'utf8');
  if ([...glue.matchAll(declaration)].length !== 4) throw new Error(`Unexpected legacy bindings in ${path}`);
  writeFileSync(path, glue.replace(declaration, ''));
}
JS

common=(-G Ninja -DCMAKE_POLICY_VERSION_MINIMUM=3.5 -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF)
emcmake cmake -S third_party/leptonica -B third_party/leptonica/build "${common[@]}" "-DCMAKE_INSTALL_PREFIX=$scratch/dep" \
  -DCMAKE_C_FLAGS=-DMINIMUM_SEVERITY=4 -DCMAKE_DISABLE_FIND_PACKAGE_GIF=ON -DCMAKE_DISABLE_FIND_PACKAGE_JPEG=ON \
  -DCMAKE_DISABLE_FIND_PACKAGE_PNG=ON -DCMAKE_DISABLE_FIND_PACKAGE_TIFF=ON -DCMAKE_DISABLE_FIND_PACKAGE_ZLIB=ON \
  -DLIBWEBP_SUPPORT=OFF -DOPENJPEG_SUPPORT=OFF
cmake --build third_party/leptonica/build --target install --parallel "${1:-4}"
emcmake cmake -S third_party/tesseract -B third_party/tesseract/build "${common[@]}" \
  "-DCMAKE_PREFIX_PATH=$scratch/dep" "-DLeptonica_DIR=$scratch/dep/lib/cmake/leptonica" \
  "-DCMAKE_CXX_FLAGS=-DTESSERACT_DISABLE_DEBUG_FONTS -DTESSERACT_IMAGEDATA_AS_PIX" \
  -DWASM_BUILD=ON -DOPENMP_BUILD=OFF -DBUILD_TRAINING_TOOLS=OFF -DGRAPHICS_DISABLED=ON \
  -DDISABLED_LEGACY_ENGINE=ON -DHAVE_SSE4_1=OFF -DDISABLE_CURL=ON -DDISABLE_TIFF=ON -DDISABLE_ARCHIVE=ON
cmake --build third_party/tesseract/build --target tesseract-core-lstm.wasm --parallel "${1:-4}"
cp third_party/tesseract/build/bin/tesseract-core-lstm.wasm.js "$project/vendor/tesseract-core/"
node "$project/scripts/split-ocr-wasm.mjs"
