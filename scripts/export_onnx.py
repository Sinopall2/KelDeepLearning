#!/usr/bin/env python
"""Ekspor dua model IndoBERT produksi ke ONNX lalu kuantisasi dinamis int8.

Tujuannya agar ml-service muat di hosting RAM kecil (Render free, 512 MB)
tanpa torch. Folder sumber `ml-service/models/` hanya DIBACA (read-only);
hasil ditulis ke `ml-service/models_onnx/<nama>/`:
    model.onnx            (int8, dipakai produksi)
    config.json, tokenizer.json, tokenizer_config.json (disalin apa adanya)

Jalankan dari root repo dengan venv ml-service (butuh torch, onnx, onnxruntime):
    ml-service/.venv/Scripts/python scripts/export_onnx.py
"""

from __future__ import annotations

import shutil
import sys
import tempfile
from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModelForSequenceClassification, AutoTokenizer

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "ml-service" / "models"
DST = ROOT / "ml-service" / "models_onnx"
MODELS = ["indobert_B_kategori", "indobert_A_prioritas"]
COPY_FILES = ["config.json", "tokenizer.json", "tokenizer_config.json"]
OPSET = 17


class _LogitsOnly(torch.nn.Module):
    def __init__(self, model: torch.nn.Module) -> None:
        super().__init__()
        self.model = model

    def forward(self, input_ids, attention_mask, token_type_ids):  # noqa: D401
        return self.model(
            input_ids=input_ids,
            attention_mask=attention_mask,
            token_type_ids=token_type_ids,
        ).logits


def export_one(name: str) -> None:
    src = SRC / name
    dst = DST / name
    dst.mkdir(parents=True, exist_ok=True)

    tokenizer = AutoTokenizer.from_pretrained(str(src))
    model = AutoModelForSequenceClassification.from_pretrained(str(src)).eval()
    wrapped = _LogitsOnly(model).eval()

    sample = tokenizer(
        ["contoh keluhan penumpang untuk ekspor", "bus terlambat"],
        truncation=True,
        max_length=128,
        padding=True,
        return_tensors="pt",
    )
    args = (sample["input_ids"], sample["attention_mask"], sample["token_type_ids"])

    with tempfile.TemporaryDirectory() as tmp:
        fp32_path = Path(tmp) / "model_fp32.onnx"
        torch.onnx.export(
            wrapped,
            args,
            str(fp32_path),
            input_names=["input_ids", "attention_mask", "token_type_ids"],
            output_names=["logits"],
            dynamic_axes={
                "input_ids": {0: "batch", 1: "seq"},
                "attention_mask": {0: "batch", 1: "seq"},
                "token_type_ids": {0: "batch", 1: "seq"},
                "logits": {0: "batch"},
            },
            opset_version=OPSET,
            do_constant_folding=True,
            dynamo=False,
        )
        quantize_dynamic(
            model_input=str(fp32_path),
            model_output=str(dst / "model.onnx"),
            weight_type=QuantType.QInt8,
        )

    for file_name in COPY_FILES:
        shutil.copy2(src / file_name, dst / file_name)

    size_mb = (dst / "model.onnx").stat().st_size / 1024 / 1024
    print(f"[ok] {name}: {dst / 'model.onnx'} ({size_mb:.1f} MB)")


def main() -> int:
    missing = [name for name in MODELS if not (SRC / name / "config.json").is_file()]
    if missing:
        print(f"Model sumber tidak ditemukan: {missing}", file=sys.stderr)
        return 1
    for name in MODELS:
        export_one(name)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
