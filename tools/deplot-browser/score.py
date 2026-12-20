"""Score complete runs against the supplied chart truth (scoring only)."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import statistics
import unicodedata


def label(text):
    text = unicodedata.normalize("NFC", str(text)).strip().lower()
    if re.fullmatch(r"-?\d+(?:\.\d+)?", text):
        return str(float(text))
    return text


def cells(table):
    result = {}
    duplicates = set()
    for line in table.replace("<0x0A>", "\n").splitlines():
        fields = [field.strip() for field in line.split("|")]
        if len(fields) != 2 or not fields[0] or fields[0].upper() == "TITLE":
            continue
        name, value = fields
        if not re.fullmatch(r"[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?", value):
            continue
        number = float(value.replace(",", "").removesuffix("%"))
        if value.endswith("%"):
            number /= 100
        key = label(name)
        if key in result:
            duplicates.add(key)
        result[key] = number
    return {key: value for key, value in result.items() if key not in duplicates}


def score(truth, tables):
    thresholds = (1, 2, 5)
    hits = Counter()
    details = {}
    for chart in truth:
        if not chart["in_scope"] or chart["file"] not in tables:
            continue
        values = cells(tables[chart["file"]])
        ticks = [tick["value"] for tick in chart["ticks"]]
        span = max(ticks) - min(ticks)
        rows = []
        for point in chart["points"]:
            read = values.get(label(point["label"]))
            err = None if read is None else abs(read - point["value"]) / span
            for threshold in thresholds:
                if err is not None and err <= threshold / 100 + 1e-12:
                    hits[str(threshold)] += 1
            rows.append({"label": point["label"], "truth": point["value"], "read": read, "error_share": err})
        details[chart["file"]] = rows
    return {"charts": len(details), "rows": sum(map(len, details.values())),
            "hits": {str(t): hits[str(t)] for t in thresholds}, "details": details}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("truth", type=Path)
    parser.add_argument("run", type=Path)
    parser.add_argument("--engine", choices=["onnx", "torch", "browser"], default="onnx")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    truth = json.loads(args.truth.read_text())
    run = json.loads(args.run.read_text())
    entries = run["charts"]
    if args.engine == "browser":
        samples = {item["file"]: item for item in entries}
    else:
        samples = {item["file"]: item[args.engine] for item in entries}
    result = score(truth, {name: item["table"] for name, item in samples.items()})
    latency = [entry["seconds"] for entry in samples.values()]
    result["seconds"] = {"min": min(latency), "median": statistics.median(latency), "max": max(latency)}
    if args.out:
        args.out.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({key: value for key, value in result.items() if key != "details"}))


if __name__ == "__main__":
    main()
