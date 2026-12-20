#!/usr/bin/env bash
set -euo pipefail
python=${PYTHON:-.deplot-venv/bin/python}
work=${1:?work directory containing source, models, and ts-all}
charts=${2:-fixtures/charts}
mkdir -p "$work/results"
for form in encoder decoder head-fp32; do
  case "$form" in
    encoder) enc=int8; dec=fp32 ;;
    decoder) enc=fp32; dec=int8 ;;
    head-fp32) enc=int8; dec=int8-head-fp32 ;;
  esac
  output="$work/results/int8-$form-diagnostic"
  "$python" -u scripts/deplot/evaluate.py "$work/source" "$charts" "$output.json" \
    --onnx "$work/models/$enc/encoder.onnx" "$work/models/$dec/decoder.onnx" \
    --input-patches "$work/ts-all" --only v03.png l03.png --threads 2
  "$python" scripts/deplot/score.py "$charts/truth.json" "$output.json" --out "$output.score.json"
done
