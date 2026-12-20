"""Export the official DePlot checkpoint as two batch-one ONNX graphs."""
import argparse
from pathlib import Path
from types import MethodType

import torch
from torch import nn
from transformers import Pix2StructForConditionalGeneration
from transformers.cache_utils import DynamicCache, EncoderDecoderCache

LAYERS = 12
HEADS = 12
HEAD_SIZE = 64
CROSS = [f"cross_{kind}_{i}" for i in range(LAYERS) for kind in ("key", "value")]
PAST = [f"past_{kind}_{i}" for i in range(LAYERS) for kind in ("key", "value")]
PRESENT = [name.replace("past_", "present_", 1) for name in PAST]


def broadcast_vision_attention(self, hidden_states, attention_mask=None,
                               position_bias=None, layer_head_mask=None,
                               output_attentions=False):
    """The inference-only vision attention, using a broadcast key mask."""
    def project(linear):
        return linear(hidden_states).reshape(1, -1, self.n_heads,
                                              self.key_value_proj_dim).transpose(1, 2)

    query, key, value = (project(linear) for linear in (self.query, self.key, self.value))
    if position_bias is None:
        position_bias = (1 - attention_mask[:, None, None, :]) * torch.finfo(query.dtype).min
    scores = query @ key.transpose(-1, -2) + position_bias
    weights = torch.softmax(scores, dim=-1)
    context = (weights @ value).transpose(1, 2).reshape(1, -1, self.inner_dim)
    return self.output(context), position_bias


class Encoder(nn.Module):
    def __init__(self, model):
        super().__init__()
        self.vision = model.encoder
        for layer in self.vision.encoder.layer:
            layer.attention.forward = MethodType(broadcast_vision_attention, layer.attention)
        # Compute the image-dependent cross-attention KV once per image.
        self.cross = nn.ModuleList(
            block.encoder_decoder_attention.attention for block in model.decoder.layer
        )

    def forward(self, patches, mask):
        hidden = self.vision(flattened_patches=patches, attention_mask=mask).last_hidden_state
        return tuple(
            projection(hidden).reshape(1, -1, HEADS, HEAD_SIZE).transpose(1, 2)
            for attention in self.cross for projection in (attention.key, attention.value)
        )


class Decoder(nn.Module):
    def __init__(self, model):
        super().__init__()
        self.text = model.decoder

    def forward(self, token, mask, *cache_tensors):
        cross, past = cache_tensors[:2 * LAYERS], cache_tensors[2 * LAYERS:]
        cache = EncoderDecoderCache(
            DynamicCache(zip(past[::2], past[1::2])),
            DynamicCache(zip(cross[::2], cross[1::2])),
        )
        # One query can see every key in its own prefix, including itself.
        step = torch.arange(past[0].shape[2], past[0].shape[2] + 1, device=token.device)
        cross_mask = (1 - mask[:, None, None, :]) * torch.finfo(mask.dtype).min
        hidden = self.text.embed_tokens(token)
        bias = None
        for block in self.text.layer:
            hidden, bias, cross_mask = block(
                hidden, None, bias, cross[0], cross_mask, cross_mask,
                past_key_values=cache, use_cache=True, cache_position=step,
            )
        logits = self.text.lm_head(self.text.final_layer_norm(hidden))
        return (logits, *(tensor for layer in cache.self_attention_cache.layers
                          for tensor in (layer.keys, layer.values)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    torch.set_num_threads(4)
    model = Pix2StructForConditionalGeneration.from_pretrained(args.source).eval()
    args.out.mkdir(parents=True, exist_ok=True)
    encoder, decoder = Encoder(model).eval(), Decoder(model).eval()
    patches = torch.randn(1, 32, 770)
    patches[:, :, :2] = 1
    mask = torch.ones(1, 32)
    # Trace with a nonempty prefix so DynamicCache records Concat. The
    # exported Concat also accepts an empty prefix on the first step.
    past = tuple(torch.randn(1, HEADS, 2, HEAD_SIZE) for _ in PAST)
    with torch.no_grad():
        cross = encoder(patches, mask)
        torch.onnx.export(
            encoder, (patches, mask), args.out / "encoder.onnx",
            input_names=["patches", "mask"], output_names=CROSS,
            dynamic_axes={"patches": {1: "patch_count"}, "mask": {1: "patch_count"},
                          **{name: {2: "patch_count"} for name in CROSS}},
            opset_version=17, dynamo=False,
        )
        print("Encoder exported", flush=True)
        torch.onnx.export(
            decoder, (torch.zeros((1, 1), dtype=torch.long), mask, *cross, *past),
            args.out / "decoder.onnx",
            input_names=["token", "mask", *CROSS, *PAST], output_names=["logits", *PRESENT],
            dynamic_axes={"mask": {1: "patch_count"},
                          **{name: {2: "patch_count"} for name in CROSS},
                          **{name: {2: "past_length"} for name in PAST},
                          **{name: {2: "present_length"} for name in PRESENT}},
            opset_version=17, dynamo=False,
        )
        print("Decoder exported", flush=True)


if __name__ == "__main__":
    main()
