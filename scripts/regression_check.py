#!/usr/bin/env python3
"""Uji regresi model kategori IndoBERT terhadap hasil Tahap 4.

Skrip membaca (read-only):
- 20 contoh salah dari ``docs/evaluation/errors/errors_B_kategori_IndoBERT.csv``
- 20 contoh benar dari ``data/splits/skenarioB_test.csv`` (baris yang tidak ada
  di berkas errors dianggap benar oleh IndoBERT pada Tahap 4)

Lalu memanggil ``POST /predict`` pada ml-service dan membandingkan label kategori
dengan hasil Tahap 4. Tidak ada berkas di ``docs/evaluation/`` yang ditulis.

Contoh:
    python scripts/regression_check.py
    python scripts/regression_check.py --base-url http://127.0.0.1:8000 --limit 20
    python scripts/regression_check.py --allow-mock

Kode keluar:
    0 = semua contoh konsisten
    1 = ada contoh yang tidak konsisten
    2 = layanan tidak dapat dipakai / mode mock / berkas input bermasalah
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import statistics
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_ERRORS = ROOT / "docs" / "evaluation" / "errors" / "errors_B_kategori_IndoBERT.csv"
DEFAULT_TEST = ROOT / "data" / "splits" / "skenarioB_test.csv"
DEFAULT_BASE_URL = os.getenv("ML_SERVICE_URL", "http://127.0.0.1:8000")


@dataclass
class Sample:
    complaint_id: str
    text: str
    transport_mode: str | None
    expected_label: str
    source: str


@dataclass
class Prediction:
    label: str
    confidence: float
    latency_ms: float


def read_csv(path: Path) -> list[dict[str, str]]:
    if not path.is_file():
        raise FileNotFoundError(f"Berkas tidak ditemukan: {path}")
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def load_error_samples(path: Path, limit: int) -> list[Sample]:
    rows = read_csv(path)
    samples: list[Sample] = []
    for row in rows[:limit]:
        text = (row.get("complaint_text") or "").strip()
        expected = (row.get("Pred_IndoBERT") or "").strip()
        if not text or not expected:
            continue
        samples.append(
            Sample(
                complaint_id=(row.get("complaint_id") or "").strip(),
                text=text,
                transport_mode=(row.get("transport_mode") or "").strip() or None,
                expected_label=expected,
                source="error",
            )
        )
    return samples


def load_correct_samples(test_path: Path, error_path: Path, limit: int) -> list[Sample]:
    error_rows = read_csv(error_path)
    error_ids = {
        (row.get("complaint_id") or "").strip()
        for row in error_rows
        if (row.get("complaint_id") or "").strip()
    }

    samples: list[Sample] = []
    for row in read_csv(test_path):
        complaint_id = (row.get("complaint_id") or "").strip()
        if complaint_id in error_ids:
            continue
        text = (row.get("complaint_text") or "").strip()
        expected = (row.get("complaint_category") or "").strip()
        if not text or not expected:
            continue
        samples.append(
            Sample(
                complaint_id=complaint_id,
                text=text,
                transport_mode=(row.get("transport_mode") or "").strip() or None,
                expected_label=expected,
                source="correct",
            )
        )
        if len(samples) >= limit:
            break
    return samples


def request_json(url: str, *, payload: dict[str, Any] | None = None, timeout: float) -> Any:
    data = None
    headers = {"Accept": "application/json"}
    method = "GET"
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
        method = "POST"

    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def health(base_url: str, timeout: float) -> dict[str, Any]:
    try:
        return request_json(f"{base_url.rstrip('/')}/health", timeout=timeout)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"/health mengembalikan HTTP {exc.code}.") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(
            f"Tidak dapat menghubungi ml-service di {base_url}: {exc.reason}"
        ) from exc


def predict(base_url: str, sample: Sample, timeout: float) -> Prediction:
    payload: dict[str, Any] = {"text": sample.text}
    if sample.transport_mode:
        payload["transport_mode"] = sample.transport_mode
    started = time.perf_counter()
    body = request_json(f"{base_url.rstrip('/')}/predict", payload=payload, timeout=timeout)
    elapsed_ms = (time.perf_counter() - started) * 1000
    kategori = body.get("kategori") or {}
    label = str(kategori.get("label") or "")
    confidence = float(kategori.get("confidence") or 0.0)
    if not label:
        raise RuntimeError(f"Respons /predict tanpa label kategori untuk {sample.complaint_id}.")
    return Prediction(label=label, confidence=confidence, latency_ms=elapsed_ms)


def percentile(values: list[float], ratio: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    index = min(len(ordered) - 1, max(0, round((len(ordered) - 1) * ratio)))
    return ordered[index]


def run(args: argparse.Namespace) -> int:
    base_url = args.base_url.rstrip("/")

    try:
        status = health(base_url, args.timeout)
    except RuntimeError as exc:
        print(f"GAGAL: {exc}", file=sys.stderr)
        return 2

    is_mock = bool(status.get("is_mock"))
    print(f"ml-service : {base_url}")
    print(f"status     : {status.get('status')} | is_mock={is_mock} | device={status.get('device')}")
    print(f"versi      : {status.get('model_version')}")
    if is_mock and not args.allow_mock:
        print(
            "GAGAL: layanan berjalan dalam MODE DEMO. Uji regresi memerlukan model asli. "
            "Gunakan --allow-mock hanya untuk menguji mekanisme skrip.",
            file=sys.stderr,
        )
        return 2

    try:
        error_samples = load_error_samples(args.errors, args.limit)
        correct_samples = load_correct_samples(args.test, args.errors, args.limit)
    except (FileNotFoundError, csv.Error) as exc:
        print(f"GAGAL: {exc}", file=sys.stderr)
        return 2

    if len(error_samples) < args.limit or len(correct_samples) < args.limit:
        print(
            f"PERINGATAN: contoh tersedia error={len(error_samples)}, benar={len(correct_samples)} "
            f"(diminta {args.limit}).",
            file=sys.stderr,
        )

    samples = error_samples + correct_samples
    if not samples:
        print("GAGAL: tidak ada contoh untuk diuji.", file=sys.stderr)
        return 2

    results: list[dict[str, Any]] = []
    latencies: list[float] = []
    for sample in samples:
        try:
            prediction = predict(base_url, sample, args.timeout)
        except (urllib.error.HTTPError, urllib.error.URLError, RuntimeError, ValueError) as exc:
            print(f"GAGAL memprediksi {sample.complaint_id}: {exc}", file=sys.stderr)
            return 2
        consistent = prediction.label == sample.expected_label
        results.append(
            {
                "sample": sample,
                "prediction": prediction,
                "consistent": consistent,
            }
        )
        latencies.append(prediction.latency_ms)

    error_results = [item for item in results if item["sample"].source == "error"]
    correct_results = [item for item in results if item["sample"].source == "correct"]

    def count_consistent(items: list[dict[str, Any]]) -> int:
        return sum(1 for item in items if item["consistent"])

    print()
    print("Ringkasan konsistensi dengan Tahap 4")
    print("-" * 78)
    print(f"{'Sumber':<44}{'n':>4}{'konsisten':>12}{'beda':>8}")
    print("-" * 78)
    for label, items in (
        ("20 contoh salah (Pred_IndoBERT)", error_results),
        ("20 contoh benar (label aktual)", correct_results),
        ("Total", results),
    ):
        consistent = count_consistent(items)
        print(f"{label:<44}{len(items):>4}{consistent:>12}{len(items) - consistent:>8}")
    print("-" * 78)

    mismatches = [item for item in results if not item["consistent"]]
    if mismatches:
        print("\nContoh yang tidak konsisten:")
        for item in mismatches:
            sample: Sample = item["sample"]
            prediction: Prediction = item["prediction"]
            print(
                f"- {sample.complaint_id} [{sample.source}] "
                f"diharapkan={sample.expected_label} "
                f"didapat={prediction.label} "
                f"(confidence={prediction.confidence:.4f})"
            )
            print(f"  teks: {sample.text[:110]}...")
    else:
        print("\nSemua contoh konsisten dengan hasil Tahap 4.")

    if latencies:
        print("\nLatensi panggilan HTTP per tiket")
        print(
            f"rata-rata={statistics.fmean(latencies):.2f} ms | "
            f"median={statistics.median(latencies):.2f} ms | "
            f"p95={percentile(latencies, 0.95):.2f} ms | "
            f"min={min(latencies):.2f} ms | maks={max(latencies):.2f} ms"
        )

    if is_mock:
        print("\nCatatan: MODE DEMO aktif; angka konsistensi di atas tidak menguji model asli.")

    return 0 if not mismatches else 1


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Uji regresi kategori IndoBERT terhadap hasil Tahap 4.",
    )
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="URL ml-service.")
    parser.add_argument("--limit", type=int, default=20, help="Jumlah contoh per kelompok.")
    parser.add_argument("--timeout", type=float, default=15.0, help="Timeout HTTP (detik).")
    parser.add_argument("--errors", type=Path, default=DEFAULT_ERRORS, help="CSV daftar salah.")
    parser.add_argument("--test", type=Path, default=DEFAULT_TEST, help="CSV skenarioB_test.")
    parser.add_argument(
        "--allow-mock",
        action="store_true",
        help="Izinkan MODE DEMO (hanya untuk menguji mekanisme skrip).",
    )
    args = parser.parse_args(argv)
    if args.limit < 1:
        parser.error("--limit minimal 1")
    return args


if __name__ == "__main__":
    raise SystemExit(run(parse_args()))
