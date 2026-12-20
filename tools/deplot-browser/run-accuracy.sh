#!/usr/bin/env bash
set -euo pipefail
python=${PYTHON:-.deplot-venv/bin/python}
work=${1:?work directory containing source, models, and ts-all}
charts=${2:-fixtures/charts}
mkdir -p "$work/results"
shift "$(( $# > 1 ? 2 : 1 ))"
if (( $# == 0 )); then
  set -- int4 int8 fp16-storage fp32 int4-encoder int4-decoder int4-head-fp32
fi
for kind; do
  encoder=$kind
  decoder=$kind
  case "$kind" in
    int4-encoder) encoder=int4; decoder=fp32 ;;
    int4-decoder) encoder=fp32; decoder=int4 ;;
    int4-head-fp32) encoder=int4 ;;
    int4-trim|int4-1536) encoder=int4; decoder=int4 ;;
  esac
  extra=()
  input="$work/ts-all"
  if [[ $kind == int4-trim ]]; then extra+=(--trim-padding); fi
  if [[ $kind == int4-1536 ]]; then input="$work/ts-1536"; extra+=(--patches 1536); fi
  "$python" -u scripts/deplot/evaluate.py "$work/source" "$charts" "$work/results/$kind.json" \
    --onnx "$work/models/$encoder/encoder.onnx" "$work/models/$decoder/decoder.onnx" \
    --input-patches "$input" "${extra[@]}" | tee "$work/results/$kind.log"
  "$python" scripts/deplot/score.py "$charts/truth.json" "$work/results/$kind.json" \
    --out "$work/results/$kind.score.json"
done
