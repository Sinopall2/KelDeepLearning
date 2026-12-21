"""Prediktor IndoBERT untuk kategori dan prioritas keluhan transportasi.

Aturan penting:
- Model dimuat SEKALI (singleton) oleh main.py saat startup.
- Preprocessing inferensi = teks apa adanya -> tokenizer Hugging Face
  (do_lower_case=true, truncation 128 token). Tidak memakai regex tokenizer
  BiLSTM dari reference/text_models.py karena itu untuk arsitektur berbeda.
- `transport_mode` diterima tetapi tidak diumpankan ke model (hanya metadata),
  `issue_type` tidak pernah dipakai karena tidak tersedia saat tiket nyata masuk.
- Jika model tidak ada/gagal dimuat, build_predictor() jatuh ke MockPredictor
  dengan is_mock=True (kecuali MOCK_MODE=never).
"""

from __future__ import annotations

import logging
import os
import threading
import time
from pathlib import Path
from typing import Any, Iterable

try:  # torch opsional: image produksi ONNX (Render) tidak memasang torch
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
except ImportError:  # pragma: no cover - diuji lewat lingkungan tanpa torch
    torch = None  # type: ignore[assignment]

logger = logging.getLogger(__name__)

ML_DIR = Path(__file__).resolve().parent

KATEGORI_LABELS = [
    "FASILITAS",
    "INFORMASI_LAYANAN",
    "KEAMANAN",
    "KENYAMANAN",
    "KETEPATAN_WAKTU",
    "PELAYANAN_PETUGAS",
]
PRIORITAS_LABELS = ["HIGH", "LOW", "MEDIUM"]

DEFAULT_MAX_LENGTH = 128
DEFAULT_BATCH_SIZE = 16
DEFAULT_KATEGORI_DIR = ML_DIR / "models" / "indobert_B_kategori"
DEFAULT_PRIORITAS_DIR = ML_DIR / "models" / "indobert_A_prioritas"


def _env_int(name: str, default: int, minimum: int, maximum: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw)
    except ValueError:
        logger.warning("Nilai %s=%r tidak valid; memakai default %s", name, raw, default)
        return default
    if not minimum <= value <= maximum:
        logger.warning("Nilai %s=%s di luar rentang; memakai default %s", name, value, default)
        return default
    return value


def _resolve_dir(value: str | None, default: Path) -> Path:
    path = Path(value) if value else default
    if not path.is_absolute():
        path = ML_DIR / path
    return path.resolve()


def _validate_model_dir(path: Path) -> None:
    if not path.is_dir():
        raise FileNotFoundError(f"Folder model tidak ditemukan: {path}")
    required = ["config.json"]
    missing = [name for name in required if not (path / name).is_file()]
    weights = ["model.safetensors", "pytorch_model.bin"]
    if not any((path / name).is_file() for name in weights):
        missing.append("model.safetensors/pytorch_model.bin")
    tokenizer_files = ["tokenizer.json", "vocab.txt", "tokenizer_config.json"]
    if not any((path / name).is_file() for name in tokenizer_files):
        missing.append("tokenizer files")
    if missing:
        raise FileNotFoundError(f"Berkas model tidak lengkap di {path}: {', '.join(missing)}")


def resolve_device(value: str | None) -> Any:
    requested = (value or "auto").lower()
    if torch is None:
        return "cpu"
    if requested == "auto":
        return torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if requested.startswith("cuda") and not torch.cuda.is_available():
        logger.warning("CUDA diminta tetapi tidak tersedia; memakai CPU")
        return torch.device("cpu")
    return torch.device(requested)


def _resolve_labels(config: Any, expected: list[str], fallback: list[str]) -> list[str]:
    id2label = getattr(config, "id2label", None) or {}
    ordered = {int(key): str(value) for key, value in id2label.items()}
    if not ordered or all(value.startswith("LABEL_") for value in ordered.values()):
        # Label generik: pakai urutan label konvensi proyek (bukan alfabet).
        ordered = {index: label for index, label in enumerate(fallback)}
    labels = [ordered[index] for index in sorted(ordered)]
    if len(labels) != len(expected):
        raise ValueError(f"Jumlah label {len(labels)} tidak sesuai: {labels}")
    if set(labels) != set(expected):
        raise ValueError(f"Label tidak dikenal: {labels}; diharapkan {expected}")
    return labels


def _normalize_text(text: str) -> str:
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Teks keluhan tidak boleh kosong.")
    return text.strip()


class MockPredictor:
    """Fallback aturan kata kunci. Selalu is_mock=True."""

    is_mock = True

    KATEGORI_KEYWORDS: dict[str, tuple[str, ...]] = {
        "FASILITAS": (
            "fasilitas", "toilet", "wc", "ac", "pendingin", "lampu", "kursi",
            "ruang tunggu", "terminal", "halte", "lift", "eskalator", "wifi",
        ),
        "INFORMASI_LAYANAN": (
            "informasi", "jadwal", "pengumuman", "papan", "aplikasi", "website",
            "situs", "call center", "tarif", "rute", "bertanya", "tidak jelas",
        ),
        "KEAMANAN": (
            "keamanan", "bahaya", "kecelakaan", "bagasi", "hilang", "copet",
            "pencopet", "darurat", "rem", "pintu", "keselamatan", "rusak",
            "ancaman", "penipuan",
        ),
        "KENYAMANAN": (
            "kotor", "bau", "panas", "sesak", "berdesakan", "sempit", "berisik",
            "bising", "tidak nyaman", "kebersihan", "ventilasi",
        ),
        "KETEPATAN_WAKTU": (
            "terlambat", "keterlambatan", "delay", "menunggu", "antre", "antri",
            "macet", "tidak tepat waktu", "batal", "perubahan jadwal", "lambat",
        ),
        "PELAYANAN_PETUGAS": (
            "petugas", "pengemudi", "sopir", "masinis", "kondektur", "ramah",
            "tidak sopan", "menolak", "penolakan", "pelayanan", "loket",
        ),
    }

    PRIORITAS_KEYWORDS: dict[str, tuple[str, ...]] = {
        "HIGH": (
            "kecelakaan", "bahaya", "kehilangan", "hilang", "rusak", "darurat",
            "luka", "keselamatan", "copet", "ancaman", "penipuan", "pemerasan",
        ),
        "MEDIUM": (
            "terlambat", "menunggu", "antre", "antri", "macet", "batal",
            "perubahan jadwal", "kotor", "sesak", "berdesakan", "tarif", "rute",
            "lambat",
        ),
        "LOW": (
            "informasi", "bertanya", "saran", "pujian", "ramah", "bersih",
        ),
    }

    # Tanpa kata kunci, prioritas default LOW (lebih aman daripada HIGH palsu).
    PRIORITAS_BASE = {"HIGH": 0.1, "MEDIUM": 0.2, "LOW": 0.4}

    def __init__(self, reason: str | None = None, device: str = "cpu") -> None:
        self.reason = reason
        self.device = device
        self.model_version = "mock-keyword-v1"
        self.max_length = DEFAULT_MAX_LENGTH
        self._lock = threading.Lock()

    @staticmethod
    def _scores(
        text: str,
        keywords: dict[str, tuple[str, ...]],
        base: float | dict[str, float] = 0.1,
    ) -> dict[str, float]:
        lowered = text.lower()
        return {
            label: (base.get(label, 0.1) if isinstance(base, dict) else base)
            + sum(lowered.count(word) for word in words)
            for label, words in keywords.items()
        }

    @staticmethod
    def _to_result(scores: dict[str, float]) -> dict[str, Any]:
        total = sum(scores.values()) or 1.0
        probabilities = {label: round(score / total, 6) for label, score in scores.items()}
        label = max(scores, key=lambda key: (scores[key], -list(scores).index(key)))
        confidence = round(scores[label] / total, 4)
        return {"label": label, "confidence": confidence, "probabilities": probabilities}

    def predict(self, text: str, transport_mode: str | None = None) -> dict[str, Any]:
        del transport_mode  # metadata saja; mock tidak memakainya
        normalized = _normalize_text(text)
        started = time.perf_counter()
        with self._lock:
            kategori = self._to_result(self._scores(normalized, self.KATEGORI_KEYWORDS))
            prioritas = self._to_result(
                self._scores(normalized, self.PRIORITAS_KEYWORDS, self.PRIORITAS_BASE)
            )
        latency_ms = (time.perf_counter() - started) * 1000
        return {
            "kategori": kategori,
            "prioritas": prioritas,
            "model_version": self.model_version,
            "is_mock": True,
            "latency_ms": round(latency_ms, 2),
        }

    def health(self) -> dict[str, Any]:
        return {
            "status": "degraded",
            "service": "ml-service",
            "is_mock": True,
            "model_version": self.model_version,
            "device": self.device,
            "max_length": self.max_length,
            "models": {
                "kategori": {"mode": "mock", "loaded": False},
                "prioritas": {"mode": "mock", "loaded": False},
            },
            "fallback_reason": self.reason or "MOCK_MODE aktif",
        }


class IndoBertPredictor:
    """Membungkus dua model IndoBERT; thread-safe untuk inferensi."""

    is_mock = False

    def __init__(
        self,
        kategori_dir: str | Path | None = None,
        prioritas_dir: str | Path | None = None,
        *,
        max_length: int = DEFAULT_MAX_LENGTH,
        device: str | None = None,
        batch_size: int = DEFAULT_BATCH_SIZE,
        model_version: str | None = None,
    ) -> None:
        if torch is None:
            raise RuntimeError(
                "torch tidak terpasang; pakai MODEL_BACKEND=onnx untuk image tanpa torch."
            )
        self.kategori_dir = _resolve_dir(
            str(kategori_dir) if kategori_dir else os.getenv("MODEL_KATEGORI_DIR"),
            DEFAULT_KATEGORI_DIR,
        )
        self.prioritas_dir = _resolve_dir(
            str(prioritas_dir) if prioritas_dir else os.getenv("MODEL_PRIORITAS_DIR"),
            DEFAULT_PRIORITAS_DIR,
        )
        _validate_model_dir(self.kategori_dir)
        _validate_model_dir(self.prioritas_dir)

        if not 8 <= max_length <= 512:
            raise ValueError("max_length harus antara 8 dan 512.")
        self.max_length = max_length
        self.batch_size = max(1, batch_size)
        self.device = resolve_device(device)
        self.model_version = model_version or os.getenv(
            "MODEL_VERSION", "indobert_B_kategori+indobert_A_prioritas"
        )
        self._lock = threading.Lock()

        logger.info("Memuat model kategori dari %s", self.kategori_dir)
        self.tokenizer_kategori = AutoTokenizer.from_pretrained(str(self.kategori_dir))
        self.model_kategori = (
            AutoModelForSequenceClassification.from_pretrained(str(self.kategori_dir))
            .to(self.device)
            .eval()
        )
        self.labels_kategori = _resolve_labels(
            self.model_kategori.config, KATEGORI_LABELS, KATEGORI_LABELS
        )
        self._validate_classifier(self.model_kategori, self.labels_kategori)

        logger.info("Memuat model prioritas dari %s", self.prioritas_dir)
        self.tokenizer_prioritas = AutoTokenizer.from_pretrained(str(self.prioritas_dir))
        self.model_prioritas = (
            AutoModelForSequenceClassification.from_pretrained(str(self.prioritas_dir))
            .to(self.device)
            .eval()
        )
        self.labels_prioritas = _resolve_labels(
            self.model_prioritas.config, PRIORITAS_LABELS, PRIORITAS_LABELS
        )
        self._validate_classifier(self.model_prioritas, self.labels_prioritas)

        if self.device.type == "cpu":
            torch.set_num_threads(max(1, min(4, os.cpu_count() or 2)))
        logger.info(
            "Model siap: kategori=%s prioritas=%s device=%s max_length=%s",
            self.labels_kategori,
            self.labels_prioritas,
            self.device,
            self.max_length,
        )

    @staticmethod
    def _validate_classifier(model: Any, labels: list[str]) -> None:
        weight = getattr(getattr(model, "classifier", None), "weight", None)
        if weight is None:
            raise ValueError("Model tidak memiliki layer classifier.")
        if int(weight.shape[0]) != len(labels):
            raise ValueError(
                f"Jumlah label ({len(labels)}) tidak cocok dengan classifier "
                f"({int(weight.shape[0])})."
            )

    def _infer_batch(
        self,
        texts: list[str],
        tokenizer: Any,
        model: Any,
        labels: list[str],
    ) -> list[dict[str, Any]]:
        encoded = tokenizer(
            texts,
            truncation=True,
            max_length=self.max_length,
            padding=True,
            return_tensors="pt",
        )
        encoded = {key: value.to(self.device) for key, value in encoded.items()}
        with torch.no_grad():
            logits = model(**encoded).logits
        probabilities = torch.softmax(logits.float(), dim=-1).cpu().tolist()
        results: list[dict[str, Any]] = []
        for row in probabilities:
            index = max(range(len(row)), key=row.__getitem__)
            results.append(
                {
                    "label": labels[index],
                    "confidence": round(float(row[index]), 4),
                    "probabilities": {
                        label: round(float(value), 6) for label, value in zip(labels, row)
                    },
                }
            )
        return results

    def _predict_task(
        self,
        texts: list[str],
        tokenizer: Any,
        model: Any,
        labels: list[str],
    ) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for start in range(0, len(texts), self.batch_size):
            results.extend(
                self._infer_batch(texts[start : start + self.batch_size], tokenizer, model, labels)
            )
        return results

    def predict(self, text: str, transport_mode: str | None = None) -> dict[str, Any]:
        del transport_mode  # metadata; model hanya memakai teks keluhan
        normalized = _normalize_text(text)
        started = time.perf_counter()
        with self._lock:
            kategori = self._predict_task(
                [normalized], self.tokenizer_kategori, self.model_kategori, self.labels_kategori
            )[0]
            prioritas = self._predict_task(
                [normalized],
                self.tokenizer_prioritas,
                self.model_prioritas,
                self.labels_prioritas,
            )[0]
        latency_ms = (time.perf_counter() - started) * 1000
        return {
            "kategori": kategori,
            "prioritas": prioritas,
            "model_version": self.model_version,
            "is_mock": False,
            "latency_ms": round(latency_ms, 2),
        }

    def predict_many(self, texts: Iterable[str]) -> list[dict[str, Any]]:
        """Untuk pengujian/regresi; tetap memakai model yang sama."""
        items = [_normalize_text(text) for text in texts]
        if not items:
            return []
        with self._lock:
            kategori = self._predict_task(
                items, self.tokenizer_kategori, self.model_kategori, self.labels_kategori
            )
            prioritas = self._predict_task(
                items, self.tokenizer_prioritas, self.model_prioritas, self.labels_prioritas
            )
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
            "device": str(self.device),
            "max_length": self.max_length,
            "models": {
                "kategori": {
                    "mode": "real",
                    "loaded": True,
                    "path": self.kategori_dir.name,
                    "labels": self.labels_kategori,
                },
                "prioritas": {
                    "mode": "real",
                    "loaded": True,
                    "path": self.prioritas_dir.name,
                    "labels": self.labels_prioritas,
                },
            },
            "fallback_reason": None,
        }


def build_predictor(
    *,
    kategori_dir: str | Path | None = None,
    prioritas_dir: str | Path | None = None,
    max_length: int | None = None,
    device: str | None = None,
    mock_mode: str | None = None,
) -> Any:
    """Muat model asli; fallback ke mock bila diizinkan."""
    mode = (mock_mode or os.getenv("MOCK_MODE", "auto")).strip().lower()
    if mode not in {"auto", "always", "never"}:
        logger.warning("MOCK_MODE=%r tidak dikenal; memakai auto", mode)
        mode = "auto"
    if mode == "always":
        return MockPredictor(reason="MOCK_MODE=always", device=str(resolve_device(device)))

    effective_max_length = (
        max_length if max_length is not None else _env_int("MODEL_MAX_LENGTH", DEFAULT_MAX_LENGTH, 8, 512)
    )
    effective_batch = _env_int("MODEL_BATCH_SIZE", DEFAULT_BATCH_SIZE, 1, 128)
    backend = os.getenv("MODEL_BACKEND", "torch").strip().lower()
    try:
        if backend == "onnx":
            # Import lambat: onnxruntime hanya wajib ada di image produksi ONNX.
            from onnx_predictor import OnnxIndoBertPredictor

            return OnnxIndoBertPredictor(
                kategori_dir=kategori_dir,
                prioritas_dir=prioritas_dir,
                max_length=effective_max_length,
                batch_size=effective_batch,
                model_version=os.getenv("MODEL_VERSION"),
                threads=_env_int("MODEL_THREADS", 0, 0, 16) or None,
            )
        if backend != "torch":
            logger.warning("MODEL_BACKEND=%r tidak dikenal; memakai torch", backend)
        return IndoBertPredictor(
            kategori_dir=kategori_dir,
            prioritas_dir=prioritas_dir,
            max_length=effective_max_length,
            device=device or os.getenv("MODEL_DEVICE", "auto"),
            batch_size=effective_batch,
            model_version=os.getenv("MODEL_VERSION"),
        )
    except Exception as exc:  # noqa: BLE001 - fallback sengaja luas
        if mode == "never":
            raise
        logger.exception("Gagal memuat model asli; beralih ke mock: %s", exc)
        return MockPredictor(reason=f"Gagal memuat model: {exc}", device=str(resolve_device(device)))
