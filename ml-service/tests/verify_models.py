"""Verifikasi independen model IndoBERT terhadap hasil evaluasi Tahap 4.

Skrip ini sengaja TIDAK memakai predictor.py agar hasil verifikasi tidak
bergantung pada kode produksi. Jalankan dari folder ml-service:

    .venv\\Scripts\\python.exe tests\\verify_models.py --task kategori
    .venv\\Scripts\\python.exe tests\\verify_models.py --task prioritas

Nilai pembanding (docs/evaluation/tables/tabel_perbandingan_model.csv):
    B kategori : Accuracy 0.7725, F1-Macro 0.7778
    A prioritas: Accuracy 0.4673, F1-Macro 0.4828
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import time
from pathlib import Path

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

ML_DIR = Path(__file__).resolve().parents[1]
ROOT = ML_DIR.parent

TASKS = {
    "kategori": {
        "model_dir": ML_DIR / "models" / "indobert_B_kategori",
        "csv": ROOT / "data" / "splits" / "skenarioB_test.csv",
        "text_col": "complaint_text",
        "label_col": "complaint_category",
        "expected_accuracy": 0.7725,
        "expected_f1": 0.7778,
        "fallback_labels": [
            "FASILITAS",
            "INFORMASI_LAYANAN",
            "KEAMANAN",
            "KENYAMANAN",
            "KETEPATAN_WAKTU",
            "PELAYANAN_PETUGAS",
        ],
    },
    "prioritas": {
        "model_dir": ML_DIR / "models" / "indobert_A_prioritas",
        "csv": ROOT / "data" / "splits" / "skenarioA_test.csv",
        "text_col": "complaint_text",
        "label_col": "priority_level",
        "expected_accuracy": 0.4673,
        "expected_f1": 0.4828,
        "fallback_labels": ["HIGH", "LOW", "MEDIUM"],
    },
}


def macro_f1(y_true: list[str], y_pred: list[str], labels: list[str]) -> float:
    scores: list[float] = []
    for label in labels:
        tp = sum(t == label and p == label for t, p in zip(y_true, y_pred))
        fp = sum(t != label and p == label for t, p in zip(y_true, y_pred))
        fn = sum(t == label and p != label for t, p in zip(y_true, y_pred))
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        scores.append(f1)
    return sum(scores) / len(scores) if scores else 0.0


def per_class_report(y_true: list[str], y_pred: list[str], labels: list[str]) -> dict:
    report = {}
    for label in labels:
        tp = sum(t == label and p == label for t, p in zip(y_true, y_pred))
        fp = sum(t != label and p == label for t, p in zip(y_true, y_pred))
        fn = sum(t == label and p != label for t, p in zip(y_true, y_pred))
        support = sum(t == label for t in y_true)
        precision = tp / (tp + fp) if tp + fp else 0.0
        recall = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
        report[label] = {
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1": round(f1, 4),
            "support": support,
        }
    return report


def resolve_labels(config, fallback: list[str]) -> dict[int, str]:
    id2label = {int(k): str(v) for k, v in (config.id2label or {}).items()}
    if not id2label or all(v.startswith("LABEL_") for v in id2label.values()):
        return {i: label for i, label in enumerate(fallback)}
    return dict(sorted(id2label.items()))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", choices=sorted(TASKS), required=True)
    parser.add_argument("--max-length", type=int, default=128)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--limit", type=int, default=0, help="0 = seluruh data uji")
    parser.add_argument("--device", default="auto")
    args = parser.parse_args()

    spec = TASKS[args.task]
    model_dir: Path = spec["model_dir"]
    if not (model_dir / "config.json").exists():
        raise SystemExit(f"Model tidak ditemukan: {model_dir}")

    device = torch.device(
        "cuda" if args.device == "auto" and torch.cuda.is_available() else
        ("cpu" if args.device == "auto" else args.device)
    )
    torch.set_num_threads(max(1, (os.cpu_count() or 2) - 1))

    tokenizer = AutoTokenizer.from_pretrained(model_dir)
    model = AutoModelForSequenceClassification.from_pretrained(model_dir)
    model.to(device)
    model.eval()
    labels = resolve_labels(model.config, spec["fallback_labels"])
    if len(labels) != int(model.classifier.weight.shape[0]):
        raise SystemExit(
            f"Label ({len(labels)}) tidak cocok dengan classifier "
            f"({model.classifier.weight.shape[0]})"
        )

    rows: list[dict] = []
    with open(spec["csv"], newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            rows.append(row)
    if args.limit:
        rows = rows[: args.limit]

    texts = [str(row[spec["text_col"]]) for row in rows]
    y_true = [str(row[spec["label_col"]]) for row in rows]
    token_lengths = [
        len(tokenizer(text, truncation=False, add_special_tokens=True)["input_ids"])
        for text in texts
    ]
    token_lengths.sort()
    p95_index = min(len(token_lengths) - 1, round(0.95 * (len(token_lengths) - 1)))
    y_pred: list[str] = []

    started = time.perf_counter()
    with torch.no_grad():
        for start in range(0, len(texts), args.batch_size):
            batch = texts[start : start + args.batch_size]
            encoded = tokenizer(
                batch,
                truncation=True,
                max_length=args.max_length,
                padding=True,
                return_tensors="pt",
            ).to(device)
            logits = model(**encoded).logits
            indices = logits.argmax(dim=-1).tolist()
            y_pred.extend(labels[index] for index in indices)
    elapsed = time.perf_counter() - started

    accuracy = sum(t == p for t, p in zip(y_true, y_pred)) / len(y_true)
    f1 = macro_f1(y_true, y_pred, list(labels.values()))
    result = {
        "task": args.task,
        "model_dir": str(model_dir.relative_to(ROOT)),
        "csv": str(spec["csv"].relative_to(ROOT)),
        "n": len(y_true),
        "max_length": args.max_length,
        "batch_size": args.batch_size,
        "device": str(device),
        "token_stats": {
            "max_tokens": max(token_lengths),
            "p95_tokens": token_lengths[p95_index],
            "over_max_length": sum(length > args.max_length for length in token_lengths),
        },
        "accuracy": round(accuracy, 4),
        "f1_macro": round(f1, 4),
        "expected_accuracy": spec["expected_accuracy"],
        "expected_f1": spec["expected_f1"],
        "match": {
            "accuracy": abs(accuracy - spec["expected_accuracy"]) <= 0.0005,
            "f1_macro": abs(f1 - spec["expected_f1"]) <= 0.0005,
        },
        "elapsed_sec": round(elapsed, 2),
        "ms_per_row": round(elapsed * 1000 / max(1, len(y_true)), 1),
        "labels": labels,
        "per_class": per_class_report(y_true, y_pred, list(labels.values())),
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if all(result["match"].values()) else 2


if __name__ == "__main__":
    raise SystemExit(main())
