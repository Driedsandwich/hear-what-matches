"""Read held-out charts with the pinned local DePlot checkpoint and write reader claims."""
import argparse
import json
import re
from pathlib import Path

from PIL import Image
import torch
from transformers import Pix2StructForConditionalGeneration, Pix2StructProcessor

PROMPT = "Generate underlying data table of the figure below:"
REVISION = "6e76d62430da16986be3426bae32301fb9115397"
NUMBER = re.compile(r"[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?|[-+]?\.\d+%?")


def table_claim(text):
    title, header, rows, unparsed = None, None, [], []
    for line in re.split(r"<0x0A>|\r?\n", text.strip()):
        line = line.strip()
        if not line:
            continue
        if line.lower().startswith("title |"):
            title = line.split("|", 1)[1].strip()
            continue
        cells = [cell.strip() for cell in line.split("|")]
        if cells[0] == "" and len(cells) > 2:
            cells.pop(0)
        if cells[-1] == "" and len(cells) > 2:
            cells.pop()
        if header is None:
            header = line
            continue
        if len(cells) != 2 or not cells[0] or not NUMBER.fullmatch(cells[1].replace("−", "-")):
            unparsed.append(line)
            continue
        label, number = cells
        value = float(number.rstrip("%").replace("−", "-").replace(",", ""))
        rows.append({"label": label, "value": value / 100 if number.endswith("%") else value})
    return {"title": title, "rows": rows, "unparsed": unparsed, "header": header}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("model", type=Path)
    cli.add_argument("fixtures", type=Path)
    cli.add_argument("out", type=Path)
    cli.add_argument("--limit", type=int)
    cli.add_argument("--threads", type=int, default=4)
    cli.add_argument("--resume", action="store_true")
    args = cli.parse_args()
    if args.limit is not None and args.limit < 1:
        cli.error("--limit must be positive")

    torch.set_num_threads(args.threads)
    torch.set_num_interop_threads(1)
    processor = Pix2StructProcessor.from_pretrained(args.model, local_files_only=True)
    model = Pix2StructForConditionalGeneration.from_pretrained(
        args.model, dtype=torch.float32, local_files_only=True, use_safetensors=True
    ).eval()
    assert next(model.parameters()).dtype == torch.float32
    truth = json.loads((args.fixtures / "truth.json").read_text())
    # Round-robin coverage if a time limit cuts off the run.
    by_tool = {}
    for chart in truth:
        if chart["split"] == "held-out" and chart["in_scope"]:
            by_tool.setdefault(chart["tool"], []).append(chart)
    order = [group[i] for i in range(max(map(len, by_tool.values())))
             for group in by_tool.values() if i < len(group)]
    selected = order[:args.limit]
    tables = json.loads(args.out.read_text()) if args.resume and args.out.exists() else []
    if [entry["id"] for entry in tables] != [entry["id"] for entry in selected[:len(tables)]]:
        cli.error("existing output is not a prefix of the requested fixture order")
    with torch.inference_mode():
        for chart in selected[len(tables):]:
            with Image.open(args.fixtures / chart["file"]) as image:
                inputs = processor(
                    images=image.convert("RGB"), text=PROMPT, return_tensors="pt", max_patches=2048
                )
            assert inputs.flattened_patches.shape[1] == 2048
            output = model.generate(**inputs, use_cache=True, max_new_tokens=512, do_sample=False)
            raw = processor.decode(output[0], skip_special_tokens=True)
            tables.append({
                "id": chart["id"], **table_claim(raw), "raw": raw, "generatedTokens": output.shape[-1] - 1,
            })
            temp = args.out.with_suffix(".tmp")
            temp.write_text(json.dumps(tables, indent=2, ensure_ascii=False) + "\n")
            temp.replace(args.out)
            print(f"DePlot completed {len(tables)}/{len(selected)}", flush=True)


if __name__ == "__main__":
    main()
