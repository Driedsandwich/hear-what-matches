"""Build the fixed prompt bitmap and a decoding-only vocabulary."""
import argparse
import json
from pathlib import Path

from transformers.models.pix2struct.image_processing_pix2struct import render_text

PROMPT = "Generate underlying data table of the figure below:"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("assets", type=Path)
    args = parser.parse_args()
    font = args.assets / "Roboto-Regular.ttf"
    bitmap = render_text(PROMPT, font_path=str(font)).convert("L")
    (args.assets / "prompt.raw").write_bytes(
        bitmap.width.to_bytes(2, "little") + bitmap.height.to_bytes(2, "little") + bitmap.tobytes()
    )
    tokenizer = json.loads((args.source / "tokenizer.json").read_text())
    assert tokenizer["decoder"]["type"] == "Metaspace"
    assert tokenizer["decoder"]["replacement"] == "▁"
    assert tokenizer["decoder"]["add_prefix_space"]
    pieces = [piece for piece, _ in tokenizer["model"]["vocab"]]
    for token in tokenizer["added_tokens"]:
        if token["id"] < len(pieces):
            pieces[token["id"]] = "" if token["special"] else token["content"]
    (args.assets / "pieces.json").write_text(
        json.dumps(pieces, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf8"
    )


if __name__ == "__main__":
    main()
