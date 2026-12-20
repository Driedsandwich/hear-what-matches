"""Run DePlot on unchanged PNG/JPEG fixtures; score in a separate step."""
import argparse
import json
from pathlib import Path
from time import perf_counter

import numpy as np
import onnxruntime as ort
from PIL import Image
import torch
from transformers import AutoProcessor, Pix2StructForConditionalGeneration

from export import HEADS, HEAD_SIZE, PAST

PROMPT = "Generate underlying data table of the figure below:"
FIVE = ("v01.png", "v07.jpg", "h04.jpg", "m03.png", "l03.png")
FONT = Path(__file__).resolve().parents[2] / "src/reader/assets/Roboto-Regular.ttf"


def fixture_files(directory, five):
    if five:
        return [directory / filename for filename in FIVE]
    return sorted(path for path in directory.iterdir()
                  if path.suffix in (".png", ".jpg") and path.stem[0] in "vhml")


class OnnxReader:
    def __init__(self, encoder, decoder, threads):
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        self.encoder = ort.InferenceSession(str(encoder), options, providers=["CPUExecutionProvider"])
        self.decoder = ort.InferenceSession(str(decoder), options, providers=["CPUExecutionProvider"])

    def run(self, patches, mask, max_tokens=256):
        begin = perf_counter()
        cross = dict(zip((out.name for out in self.encoder.get_outputs()),
                         self.encoder.run(None, {"patches": patches, "mask": mask})))
        encoder_time = perf_counter() - begin
        empty = np.empty((1, HEADS, 0, HEAD_SIZE), dtype=np.float32)
        past = dict.fromkeys(PAST, empty)
        token = np.zeros((1, 1), dtype=np.int64)
        ids = []
        for _ in range(max_tokens):
            logits, *present = self.decoder.run(None, {"token": token, "mask": mask, **cross, **past})
            token[0, 0] = logits.argmax()
            ids.append(int(token[0, 0]))
            if ids[-1] == 1:
                break
            past = dict(zip(PAST, present))
        return ids, encoder_time


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("charts", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--onnx", type=Path, nargs=2, metavar=("ENC", "DEC"))
    parser.add_argument("--torch", action="store_true")
    selection = parser.add_mutually_exclusive_group()
    selection.add_argument("--five", action="store_true")
    selection.add_argument("--only", nargs="+", metavar="FIXTURE", help="evaluate named fixture image files")
    parser.add_argument("--patches", default=2048, type=int)
    parser.add_argument("--trim-padding", action="store_true")
    parser.add_argument("--ts-patches", type=Path)
    parser.add_argument("--save-patches", type=Path)
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--font", default=str(FONT), help="Roboto by default; use default for the official font")
    parser.add_argument("--input-patches", type=Path, help="read TS float32 patches instead of preprocessing")
    args = parser.parse_args()
    torch.set_num_threads(args.threads)
    processor = AutoProcessor.from_pretrained(args.source)
    start = perf_counter()
    model = Pix2StructForConditionalGeneration.from_pretrained(args.source).eval() if args.torch else None
    onnx = OnnxReader(*args.onnx, args.threads) if args.onnx else None
    startup = perf_counter() - start
    rows = []
    files = [args.charts / name for name in args.only] if args.only else fixture_files(args.charts, args.five)
    for path in files:
        start = perf_counter()
        if args.input_patches:
            patches = np.fromfile(args.input_patches / f"{path.stem}.f32", dtype="<f4").reshape(1, args.patches, 770)
            mask = (patches[:, :, 0] != 0).astype(np.float32)
            features = {"flattened_patches": torch.from_numpy(patches), "attention_mask": torch.from_numpy(mask)}
        else:
            kwargs = {} if args.font == "default" else {"font_path": args.font}
            with Image.open(path) as image:
                features = processor.image_processor.preprocess(
                    images=image.convert("RGB"), header_text=PROMPT, return_tensors="pt",
                    max_patches=args.patches, **kwargs,
                )
            patches, mask = features.flattened_patches.numpy(), features.attention_mask.numpy()
        preprocess_time = perf_counter() - start
        np.testing.assert_array_equal(mask, patches[:, :, 0] != 0)
        actual_count = int(mask.sum())
        entry = {"file": path.name, "preprocess_s": preprocess_time, "actual_count": actual_count}
        if args.save_patches:
            args.save_patches.mkdir(parents=True, exist_ok=True)
            patches.tofile(args.save_patches / f"{path.stem}.f32")
        if args.trim_padding:
            patches, mask = patches[:, :actual_count], mask[:, :actual_count]
        if model:
            start = perf_counter()
            with torch.inference_mode():
                tokens = model.generate(**features, do_sample=False, num_beams=1, use_cache=True,
                                        max_new_tokens=256)[0, 1:].tolist()
            entry["torch"] = {"seconds": perf_counter() - start, "tokens": tokens,
                              "table": processor.decode(tokens, skip_special_tokens=True)}
        if onnx:
            start = perf_counter()
            tokens, enc = onnx.run(patches, mask)
            elapsed = perf_counter() - start
            entry["onnx"] = {"seconds": elapsed, "encoder_s": enc, "tokens": tokens,
                             "table": processor.decode(tokens, skip_special_tokens=True)}
            if model:
                entry["same_tokens"] = tokens == entry["torch"]["tokens"]
                entry["same_table"] = entry["onnx"]["table"] == entry["torch"]["table"]
            if args.ts_patches:
                ts = np.fromfile(args.ts_patches / f"{path.stem}.f32", dtype="<f4").reshape(patches.shape)
                ts_mask = (ts[:, :, 0] != 0).astype(np.float32)
                max_delta = float(np.max(np.abs(ts - patches)))
                ts_tokens, _ = onnx.run(ts, ts_mask)
                entry["ts"] = {"max_patch_delta": max_delta, "same_mask": bool(np.array_equal(ts_mask, mask)),
                               "same_tokens": ts_tokens == tokens, "tokens": ts_tokens,
                               "table": processor.decode(ts_tokens, skip_special_tokens=True)}
                entry["ts"]["same_table"] = entry["ts"]["table"] == entry["onnx"]["table"]
        elapsed = {key: round(entry[key]["seconds"], 3) for key in ("torch", "onnx") if key in entry}
        print(path.name, actual_count, elapsed, entry.get("same_tokens"), flush=True)
        rows.append(entry)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps({"threads": args.threads, "startup_s": startup,
                                           "patches": args.patches, "trim": args.trim_padding,
                                           "charts": rows}, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
