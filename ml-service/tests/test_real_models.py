"""Uji kontrak model asli (lambat: memuat ±950 MB)."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from main import create_app
from predictor import (
    DEFAULT_KATEGORI_DIR,
    DEFAULT_PRIORITAS_DIR,
    KATEGORI_LABELS,
    PRIORITAS_LABELS,
    IndoBertPredictor,
)

MODELS_READY = all(
    (Path(directory) / "config.json").exists()
    and (Path(directory) / "model.safetensors").exists()
    for directory in (DEFAULT_KATEGORI_DIR, DEFAULT_PRIORITAS_DIR)
)

pytestmark = [
    pytest.mark.slow,
    pytest.mark.skipif(not MODELS_READY, reason="Folder model produksi tidak tersedia"),
]


@pytest.fixture(scope="module")
def predictor():
    return IndoBertPredictor(device="cpu", max_length=128)


def test_real_model_contract(predictor):
    result = predictor.predict("Bagasi saya rusak setelah tiba di terminal.", "PESAWAT")
    assert result["is_mock"] is False
    assert result["kategori"]["label"] in KATEGORI_LABELS
    assert result["prioritas"]["label"] in PRIORITAS_LABELS
    assert 0.0 <= result["kategori"]["confidence"] <= 1.0
    assert abs(sum(result["kategori"]["probabilities"].values()) - 1.0) < 1e-5
    assert abs(sum(result["prioritas"]["probabilities"].values()) - 1.0) < 1e-5
    assert result["latency_ms"] > 0


def test_real_health(predictor):
    health = predictor.health()
    assert health["status"] == "ok"
    assert health["is_mock"] is False
    assert health["device"] == "cpu"
    assert health["models"]["kategori"]["loaded"] is True
    assert health["models"]["prioritas"]["loaded"] is True


def test_real_batch_prediction(predictor):
    results = predictor.predict_many(
        [
            "Toilet di terminal kotor dan berbau.",
            "Petugas menolak membantu penumpang.",
        ]
    )
    assert len(results) == 2
    assert all(item["kategori"]["label"] in KATEGORI_LABELS for item in results)
    assert all(item["prioritas"]["label"] in PRIORITAS_LABELS for item in results)


def test_real_api_endpoints(predictor):
    app = create_app(predictor=predictor)
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["is_mock"] is False
        assert health.json()["status"] == "ok"

        response = client.post(
            "/predict",
            json={"text": "Bagasi saya rusak setelah tiba.", "transport_mode": "PESAWAT"},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["is_mock"] is False
        assert body["kategori"]["label"] in KATEGORI_LABELS
        assert body["prioritas"]["label"] in PRIORITAS_LABELS
        assert body["latency_ms"] > 0
