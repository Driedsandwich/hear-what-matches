"""Record the size and SHA-256 of generated model files."""
import argparse
import hashlib
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    work = parser.parse_args().work
    print("path\tbytes\tsha256")
    files = [work / "source/model.safetensors", *sorted((work / "models").glob("*/*.onnx"))]
    for path in files:
        with path.open("rb") as handle:
            sha = hashlib.file_digest(handle, "sha256").hexdigest()
        print(path.relative_to(work), path.stat().st_size, sha, sep="\t")


if __name__ == "__main__":
    main()
