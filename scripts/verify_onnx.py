#!/usr/bin/env python
"""Bandingkan model ONNX int8 dengan model torch fp32 produksi.

Mengukur pada split uji (read-only):
- kategori : data/splits/skenarioB_test.csv (model indobert_B_kategori)
- prioritas: data/splits/skenarioA_test.csv (model indobert_A_prioritas)

Keluaran: kesamaan token, kesepakatan label torch vs ONNX, selisih
probabilitas maksimum, Accuracy & F1-Macro masing-masing terhadap label
asli, serta puncak RAM proses ONNX tanpa torch (simulasi Render).

    ml-service/.venv/Scripts/python scripts/verify_onnx.py
"""

from __future__ import annotations

import csv
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ML_DIR = ROOT / "ml-service"
sys.path.insert(0, str(ML_DIR))

SPLITS = {
    "kategori": (ROOT / "data/splits/skenarioB_test.csv", "complaint_category"),
    "prioritas": (ROOT / "data/splits/skenarioA_test.csv", "priority_level"),
}


def read_split(path: Path, label_col: str) -> tuple[list[str], list[str]]:
    with path.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    return [row["complaint_text"] for row in rows], [row[label_col] for row in rows]


def macro_f1(truth: list[str], pred: list[str]) -> float:
    labels = sorted(set(truth))
    scores = []
    for label in labels:
        tp = sum(1 for t, p in zip(truth, pred) if t == label and p == label)
        fp = sum(1 for t, p in zip(truth, pred) if t != label and p == label)
        fn = sum(1 for t, p in zip(truth, pred) if t == label and p != label)
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        scores.append(2 * precision * recall / (precision + recall) if precision + recall else 0.0)
    return sum(scores) / len(scores)


def accuracy(truth: list[str], pred: list[str]) -> float:
    return sum(1 for t, p in zip(truth, pred) if t == p) / len(truth)


MEMORY_PROBE = r"""
import sys, json, os
sys.modules["torch"] = None  # simulasikan image tanpa torch
sys.path.insert(0, os.environ["ML_DIR"])
import psutil
proc = psutil.Process()
from onnx_predictor import OnnxIndoBertPredictor
p = OnnxIndoBertPredictor(threads=1)
after_load = proc.memory_info().rss
peak = after_load
text = "Saya ingin menyampaikan keluhan " * 40
for _ in range(5):
    p.predict(text)
    peak = max(peak, proc.memory_info().rss)
print(json.dumps({"rss_after_load_mb": after_load / 2**20, "rss_peak_mb": peak / 2**20,
                  "torch_loaded": "torch" in sys.modules and sys.modules["torch"] is not None}))
"""


def memory_probe() -> dict:
    env = {**os.environ, "ML_DIR": str(ML_DIR)}
    out = subprocess.run(
        [sys.executable, "-c", MEMORY_PROBE], env=env, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout.strip().splitlines()[-1])


def main() -> int:
    from transformers import AutoTokenizer

    from onnx_predictor import OnnxIndoBertPredictor
    from predictor import IndoBertPredictor

    torch_p = IndoBertPredictor(device="cpu")
    onnx_p = OnnxIndoBertPredictor()
    hf_tok = AutoTokenizer.from_pretrained(str(torch_p.kategori_dir))

    report: dict[str, dict] = {}
    for task, (path, label_col) in SPLITS.items():
        texts, truth = read_split(path, label_col)

        token_mismatch = 0
        for text in texts:
            hf_ids = hf_tok(text, truncation=True, max_length=128)["input_ids"]
            onnx_task = onnx_p.kategori if task == "kategori" else onnx_p.prioritas
            onnx_task.tokenizer.no_padding()
            ids = onnx_task.tokenizer.encode(text).ids
            onnx_task.tokenizer.enable_padding(pad_id=0, pad_token="[PAD]")
            token_mismatch += int(hf_ids != ids)

        torch_out = [r[task] for r in torch_p.predict_many(texts)]
        onnx_out = [r[task] for r in onnx_p.predict_many(texts)]
        torch_pred = [r["label"] for r in torch_out]
        onnx_pred = [r["label"] for r in onnx_out]
        max_diff = max(
            abs(a["probabilities"][k] - b["probabilities"][k])
            for a, b in zip(torch_out, onnx_out)
            for k in a["probabilities"]
        )
        report[task] = {
            "n": len(texts),
            "token_mismatch": token_mismatch,
            "label_agreement": round(accuracy(torch_pred, onnx_pred), 4),
            "max_prob_diff": round(max_diff, 4),
            "torch_accuracy": round(accuracy(truth, torch_pred), 4),
            "torch_f1_macro": round(macro_f1(truth, torch_pred), 4),
            "onnx_accuracy": round(accuracy(truth, onnx_pred), 4),
            "onnx_f1_macro": round(macro_f1(truth, onnx_pred), 4),
        }

    report["memory_onnx_no_torch"] = {k: (round(v, 1) if isinstance(v, float) else v)
                                      for k, v in memory_probe().items()}
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
