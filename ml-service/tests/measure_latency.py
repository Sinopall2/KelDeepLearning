"""Ukur latensi per tiket (kategori + prioritas) sesuai Fase 8.

Jalankan dari ml-service:
    .venv\\Scripts\\python.exe tests\\measure_latency.py --n 50

Hasil resmi Fase 8 seharusnya disimpan di docs/evaluation/hasil_pengukuran_latensi.md.
Folder tersebut read-only menurut AGENTS.md, sehingga angka dicatat sementara di
docs/architecture/asumsi.md sampai ada izin menulis ke folder evaluasi.
"""

from __future__ import annotations

import argparse
import csv
import json
import statistics
import sys
import time
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]
ROOT = ML_DIR.parent
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from predictor import DEFAULT_KATEGORI_DIR, DEFAULT_PRIORITAS_DIR, IndoBertPredictor


def percentile(values: list[float], fraction: float) -> float:
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, round(fraction * (len(ordered) - 1))))
    return ordered[index]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--n", type=int, default=50)
    parser.add_argument("--warmup", type=int, default=3)
    parser.add_argument("--csv", default=str(ROOT / "data" / "splits" / "skenarioB_test.csv"))
    args = parser.parse_args()

    if not (
        (DEFAULT_KATEGORI_DIR / "config.json").exists()
        and (DEFAULT_PRIORITAS_DIR / "config.json").exists()
    ):
        raise SystemExit("Model produksi tidak tersedia; pengukuran latensi dibatalkan.")

    with open(args.csv, newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    texts = [str(row["complaint_text"]) for row in rows[: args.n]]
    if len(texts) < args.n:
        raise SystemExit(f"Butuh {args.n} teks, hanya tersedia {len(texts)}.")

    predictor = IndoBertPredictor(device="cpu", max_length=128)
    for text in texts[: args.warmup]:
        predictor.predict(text)

    samples: list[float] = []
    internal: list[float] = []
    for text in texts:
        started = time.perf_counter()
        result = predictor.predict(text)
        samples.append((time.perf_counter() - started) * 1000)
        internal.append(float(result["latency_ms"]))

    output = {
        "n": len(samples),
        "warmup": args.warmup,
        "device": "cpu",
        "max_length": 128,
        "models": "indobert_B_kategori + indobert_A_prioritas",
        "model_version": result["model_version"],
        "external_ms": {
            "mean": round(statistics.fmean(samples), 2),
            "median": round(statistics.median(samples), 2),
            "p95": round(percentile(samples, 0.95), 2),
            "min": round(min(samples), 2),
            "max": round(max(samples), 2),
        },
        "internal_ms": {
            "mean": round(statistics.fmean(internal), 2),
            "median": round(statistics.median(internal), 2),
            "p95": round(percentile(internal, 0.95), 2),
        },
        "note": "Satu sampel = satu tiket melalui kedua model (batch 1).",
    }
    print(json.dumps(output, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
