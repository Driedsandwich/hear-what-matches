#!/usr/bin/env bash
set -euo pipefail
python=${PYTHON:-.deplot-venv/bin/python}
work=${1:?work directory containing source, models, and ts-all}
charts=${2:-fixtures/charts}
mkdir -p "$work/results"
./node_modules/.bin/tsx scripts/deplot/ts-patches.ts "$charts" "$work/ts-1536" \
  --max-patches 1536 v01.png v07.jpg h04.jpg m03.png l03.png
for trial in baseline trim 1536; do
  args=()
  input="$work/ts-all"
  case "$trial" in
    trim) args+=(--trim-padding) ;;
    1536) args+=(--patches 1536); input="$work/ts-1536" ;;
  esac
  output="$work/results/t5-$trial"
  "$python" -u scripts/deplot/evaluate.py "$work/source" "$charts" "$output.json" \
    --onnx "$work/models/int4/encoder.onnx" "$work/models/int4/decoder.onnx" \
    --input-patches "$input" --five "${args[@]}"
  "$python" scripts/deplot/score.py "$charts/truth.json" "$output.json" --out "$output.score.json"
done
