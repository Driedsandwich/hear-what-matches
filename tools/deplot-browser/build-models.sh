#!/usr/bin/env bash
set -euo pipefail
python=${PYTHON:-.deplot-venv/bin/python}
work=${1:?directory for the downloaded and converted weights}
source="$work/source"
models="$work/models"
revision=6e76d62430da16986be3426bae32301fb9115397
original_sha=ab90055611f42fee327d9ecf3c9cdac63e847bd19a0ac8ea86b0e8134fe0711b
mkdir -p "$source" "$models"
for name in README.md config.json preprocessor_config.json tokenizer.json tokenizer_config.json special_tokens_map.json spiece.model model.safetensors; do
  if [[ ! -s "$source/$name" ]]; then
    curl -fLsS --retry 2 -o "$source/$name.part" \
      "https://huggingface.co/google/deplot/resolve/$revision/$name"
    mv "$source/$name.part" "$source/$name"
  fi
done
printf '%s  %s\n' "$original_sha" "$source/model.safetensors" | sha256sum --check
"$python" scripts/deplot/assets.py "$source" src/reader/assets
"$python" -u scripts/deplot/export.py "$source" "$models/fp32"
for kind in int4 int8 fp16-storage; do
  "$python" -u scripts/deplot/quantize.py "$models/fp32" "$models/$kind" "$kind"
done
"$python" -u scripts/deplot/quantize.py "$models/fp32" "$models/int4-head-fp32" int4-head-fp32 --part decoder
"$python" -u scripts/deplot/quantize.py "$models/fp32" "$models/int8-head-fp32" int8-head-fp32 --part decoder
"$python" scripts/deplot/manifest.py "$work" > "$work/model-manifest.tsv"
