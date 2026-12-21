"""Prediktor IndoBERT berbasis ONNX Runtime (int8), tanpa torch.

Dipakai bila MODEL_BACKEND=onnx, mis. di Render free (RAM 512 MB).
Model berasal dari `scripts/export_onnx.py` (kuantisasi dinamis int8 dari
model produksi yang sama). Preprocessing identik dengan IndoBertPredictor:
teks apa adanya -> tokenizer.json yang sama (lowercase oleh normalizer),
truncation 128 token, [CLS]/[SEP] dari post-processor tokenizer.

Kontrak keluaran (`predict`, `predict_many`, `health`) sama persis dengan
IndoBertPredictor sehingga main.py dan web/ tidak perlu tahu backend-nya.
"""

from __future__ import annotations

import json
import logging
import os
import threading
import time
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Iterable

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

from predictor import (
    DEFAULT_BATCH_SIZE,
    DEFAULT_MAX_LENGTH,
    KATEGORI_LABELS,
    ML_DIR,
    PRIORITAS_LABELS,
    _normalize_text,
    _resolve_dir,
    _resolve_labels,
)

logger = logging.getLogger(__name__)

DEFAULT_ONNX_KATEGORI_DIR = ML_DIR / "models_onnx" / "indobert_B_kategori"
DEFAULT_ONNX_PRIORITAS_DIR = ML_DIR / "models_onnx" / "indobert_A_prioritas"


def _validate_onnx_dir(path: Path) -> None:
    if not path.is_dir():
        raise FileNotFoundError(f"Folder model ONNX tidak ditemukan: {path}")
    missing = [
        name
        for name in ("model.onnx", "config.json", "tokenizer.json")
        if not (path / name).is_file()
    ]
    if missing:
        raise FileNotFoundError(f"Berkas model ONNX tidak lengkap di {path}: {', '.join(missing)}")


def _softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - logits.max(axis=-1, keepdims=True)
    exp = np.exp(shifted)
    return exp / exp.sum(axis=-1, keepdims=True)


class _OnnxTask:
    """Satu model klasifikasi: tokenizer + sesi ONNX + label."""

    def __init__(self, model_dir: Path, expected: list[str], max_length: int, threads: int) -> None:
        _validate_onnx_dir(model_dir)
        self.dir = model_dir

        self.tokenizer = Tokenizer.from_file(str(model_dir / "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=max_length)
        pad_id = self.tokenizer.token_to_id("[PAD]")
        self.tokenizer.enable_padding(pad_id=0 if pad_id is None else pad_id, pad_token="[PAD]")

        config = json.loads((model_dir / "config.json").read_text(encoding="utf-8"))
        self.labels = _resolve_labels(
            SimpleNamespace(id2label=config.get("id2label") or {}), expected, expected
        )

        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        options.inter_op_num_threads = 1
        options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        # Hemat RAM: tanpa arena memori yang menahan buffer besar setelah inferensi.
        options.enable_cpu_mem_arena = False
        options.enable_mem_pattern = False
        self.session = ort.InferenceSession(
            str(model_dir / "model.onnx"),
            sess_options=options,
            providers=["CPUExecutionProvider"],
        )
        self.input_names = {item.name for item in self.session.get_inputs()}

        n_out = int(self.session.get_outputs()[0].shape[-1])
        if n_out != len(self.labels):
            raise ValueError(
                f"Jumlah label ({len(self.labels)}) tidak cocok dengan output model ({n_out})."
            )

    def infer(self, texts: list[str]) -> list[dict[str, Any]]:
        encodings = self.tokenizer.encode_batch(texts)
        feeds = {
            "input_ids": np.array([e.ids for e in encodings], dtype=np.int64),
            "attention_mask": np.array([e.attention_mask for e in encodings], dtype=np.int64),
            "token_type_ids": np.array([e.type_ids for e in encodings], dtype=np.int64),
        }
        feeds = {key: value for key, value in feeds.items() if key in self.input_names}
        logits = self.session.run(None, feeds)[0].astype(np.float32)
        probabilities = _softmax(logits).tolist()

        results: list[dict[str, Any]] = []
        for row in probabilities:
            index = max(range(len(row)), key=row.__getitem__)
            results.append(
                {
                    "label": self.labels[index],
                    "confidence": round(float(row[index]), 4),
                    "probabilities": {
                        label: round(float(value), 6) for label, value in zip(self.labels, row)
                    },
                }
            )
        return results


class OnnxIndoBertPredictor:
    """Pengganti IndoBertPredictor yang hemat memori (ONNX int8, CPU)."""

    is_mock = False

    def __init__(
        self,
        kategori_dir: str | Path | None = None,
        prioritas_dir: str | Path | None = None,
        *,
        max_length: int = DEFAULT_MAX_LENGTH,
        batch_size: int = DEFAULT_BATCH_SIZE,
        model_version: str | None = None,
        threads: int | None = None,
    ) -> None:
        self.kategori_dir = _resolve_dir(
            str(kategori_dir) if kategori_dir else os.getenv("MODEL_KATEGORI_DIR"),
            DEFAULT_ONNX_KATEGORI_DIR,
        )
        self.prioritas_dir = _resolve_dir(
            str(prioritas_dir) if prioritas_dir else os.getenv("MODEL_PRIORITAS_DIR"),
            DEFAULT_ONNX_PRIORITAS_DIR,
        )
        if not 8 <= max_length <= 512:
            raise ValueError("max_length harus antara 8 dan 512.")
        self.max_length = max_length
        self.batch_size = max(1, batch_size)
        self.device = "cpu"
        self.model_version = model_version or os.getenv(
            "MODEL_VERSION", "indobert_B_kategori+indobert_A_prioritas (onnx-int8)"
        )
        n_threads = threads or max(1, min(4, os.cpu_count() or 1))
        self._lock = threading.Lock()

        logger.info("Memuat model ONNX kategori dari %s", self.kategori_dir)
        self.kategori = _OnnxTask(self.kategori_dir, KATEGORI_LABELS, max_length, n_threads)
        logger.info("Memuat model ONNX prioritas dari %s", self.prioritas_dir)
        self.prioritas = _OnnxTask(self.prioritas_dir, PRIORITAS_LABELS, max_length, n_threads)
        logger.info(
            "Model ONNX siap: kategori=%s prioritas=%s threads=%s",
            self.kategori.labels,
            self.prioritas.labels,
            n_threads,
        )

    def _predict_task(self, texts: list[str], task: _OnnxTask) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for start in range(0, len(texts), self.batch_size):
            results.extend(task.infer(texts[start : start + self.batch_size]))
        return results

    def predict(self, text: str, transport_mode: str | None = None) -> dict[str, Any]:
        del transport_mode  # metadata; model hanya memakai teks keluhan
        normalized = _normalize_text(text)
        started = time.perf_counter()
        with self._lock:
            kategori = self._predict_task([normalized], self.kategori)[0]
            prioritas = self._predict_task([normalized], self.prioritas)[0]
        latency_ms = (time.perf_counter() - started) * 1000
        return {
            "kategori": kategori,
            "prioritas": prioritas,
            "model_version": self.model_version,
            "is_mock": False,
            "latency_ms": round(latency_ms, 2),
        }

    def predict_many(self, texts: Iterable[str]) -> list[dict[str, Any]]:
        items = [_normalize_text(text) for text in texts]
        if not items:
            return []
        with self._lock:
            kategori = self._predict_task(items, self.kategori)
            prioritas = self._predict_task(items, self.prioritas)
        return [
            {
                "kategori": kat,
                "prioritas": pri,
                "model_version": self.model_version,
                "is_mock": False,
            }
            for kat, pri in zip(kategori, prioritas)
        ]

    def health(self) -> dict[str, Any]:
        return {
            "status": "ok",
            "service": "ml-service",
            "is_mock": False,
            "model_version": self.model_version,
            "device": "cpu (onnx-int8)",
            "max_length": self.max_length,
            "models": {
                "kategori": {
                    "mode": "real",
                    "loaded": True,
                    "path": self.kategori_dir.name,
                    "labels": self.kategori.labels,
                },
                "prioritas": {
                    "mode": "real",
                    "loaded": True,
                    "path": self.prioritas_dir.name,
                    "labels": self.prioritas.labels,
                },
            },
            "fallback_reason": None,
        }
