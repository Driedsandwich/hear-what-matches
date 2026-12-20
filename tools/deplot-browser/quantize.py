"""Make smaller ONNX variants while preserving the FP32 cache interface."""
import argparse
import logging
from pathlib import Path

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper
from onnxruntime.quantization import QuantType, quantize_dynamic
from onnxruntime.quantization.matmul_nbits_quantizer import MatMulNBitsQuantizer

logging.basicConfig(level=logging.WARNING, force=True)
logging.getLogger("onnxruntime.quantization.matmul_nbits_quantizer").setLevel(logging.WARNING)


def fp16_storage(src, dst):
    """Store learned parameters as FP16 and cast to FP32 for computation."""
    model = onnx.load(src)
    casts = []
    for index, weight in enumerate(model.graph.initializer):
        if weight.data_type != TensorProto.FLOAT or len(weight.dims) < 2:
            continue
        original = weight.name
        half = numpy_helper.to_array(weight).astype(np.float16)
        if not np.all(np.isfinite(half)):
            raise ValueError(f"FP16 overflow in {original}")
        weight.CopyFrom(numpy_helper.from_array(half, f"weight_fp16_{index}"))
        casts.append(helper.make_node("Cast", [weight.name], [original], to=TensorProto.FLOAT))
    original_nodes = list(model.graph.node)
    del model.graph.node[:]
    model.graph.node.extend(casts + original_nodes)
    onnx.save(model, dst)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fp32", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("kind", choices=["int8", "int8-head-fp32", "int4", "int4-head-fp32", "fp16-storage"])
    parser.add_argument("--part", choices=["encoder", "decoder"])
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for part in ([args.part] if args.part else ["encoder", "decoder"]):
        src, dst = (directory / f"{part}.onnx" for directory in (args.fp32, args.out))
        temporary = dst.with_suffix(".tmp")
        exclude = []
        if args.kind.endswith("-head-fp32") and part == "decoder":
            model = onnx.load(src)
            exclude = [node.name for node in model.graph.node if "lm_head" in node.name and node.op_type == "MatMul"]
            del model
            if len(exclude) != 1:
                raise ValueError("Expected one LM head MatMul")
        if args.kind.startswith("int8"):
            quantize_dynamic(src, temporary, per_channel=True, weight_type=QuantType.QInt8,
                             op_types_to_quantize=["MatMul"], nodes_to_exclude=exclude,
                             extra_options={"MatMulConstBOnly": True})
        elif args.kind.startswith("int4"):
            quantizer = MatMulNBitsQuantizer(str(src), block_size=32, is_symmetric=True,
                                           accuracy_level=1, nodes_to_exclude=exclude)
            quantizer.process()
            quantizer.model.save_model_to_file(str(temporary), use_external_data_format=False)
        else:
            fp16_storage(src, temporary)
        temporary.replace(dst)
        print(dst, dst.stat().st_size, flush=True)


if __name__ == "__main__":
    main()
