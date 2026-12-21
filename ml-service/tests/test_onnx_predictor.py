"""Uji backend ONNX int8 (MODEL_BACKEND=onnx), target Render free."""

import json
import os
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from main import create_app
from predictor import KATEGORI_LABELS, PRIORITAS_LABELS, MockPredictor, build_predictor

ML_DIR = Path(__file__).resolve().parents[1]
ONNX_KATEGORI = ML_DIR / "models_onnx" / "indobert_B_kategori"
ONNX_PRIORITAS = ML_DIR / "models_onnx" / "indobert_A_prioritas"
ONNX_READY = all(
    (directory / "model.onnx").is_file() and (directory / "tokenizer.json").is_file()
    for directory in (ONNX_KATEGORI, ONNX_PRIORITAS)
)

needs_onnx = pytest.mark.skipif(
    not ONNX_READY, reason="models_onnx belum ada (jalankan scripts/export_onnx.py)"
)


def test_onnx_backend_missing_dir_falls_back_to_mock(monkeypatch, tmp_path):
    monkeypatch.setenv("MODEL_BACKEND", "onnx")
    monkeypatch.setenv("MODEL_KATEGORI_DIR", str(tmp_path / "x"))
    monkeypatch.setenv("MODEL_PRIORITAS_DIR", str(tmp_path / "y"))
    predictor = build_predictor(mock_mode="auto")
    assert isinstance(predictor, MockPredictor)


@needs_onnx
def test_onnx_backend_contract(monkeypatch):
    monkeypatch.setenv("MODEL_BACKEND", "onnx")
    monkeypatch.setenv("MODEL_KATEGORI_DIR", str(ONNX_KATEGORI))
    monkeypatch.setenv("MODEL_PRIORITAS_DIR", str(ONNX_PRIORITAS))
    monkeypatch.delenv("ML_API_KEY", raising=False)
    predictor = build_predictor(mock_mode="never")
    assert predictor.is_mock is False

    with TestClient(create_app(predictor=predictor)) as client:
        health = client.get("/health").json()
        assert health["status"] == "ok"
        assert health["is_mock"] is False

        body = client.post(
            "/predict", json={"text": "Bagasi saya rusak setelah tiba di terminal."}
        ).json()
        assert body["is_mock"] is False
        assert body["kategori"]["label"] in KATEGORI_LABELS
        assert body["prioritas"]["label"] in PRIORITAS_LABELS
        assert abs(sum(body["kategori"]["probabilities"].values()) - 1.0) < 1e-4


@needs_onnx
def test_onnx_backend_runs_without_torch():
    """Image Render tidak memasang torch: pastikan backend ONNX tidak membutuhkannya."""
    probe = (
        "import sys, json; sys.modules['torch'] = None; "
        f"sys.path.insert(0, {str(ML_DIR)!r}); "
        "from onnx_predictor import OnnxIndoBertPredictor; "
        "p = OnnxIndoBertPredictor(threads=1); "
        "r = p.predict('Kereta terlambat dua jam.'); "
        "print(json.dumps({'is_mock': r['is_mock'], 'label': r['kategori']['label']}))"
    )
    env = {k: v for k, v in os.environ.items() if not k.startswith("MODEL_")}
    out = subprocess.run(
        [sys.executable, "-c", probe], capture_output=True, text=True, check=True, env=env
    )
    result = json.loads(out.stdout.strip().splitlines()[-1])
    assert result["is_mock"] is False
    assert result["label"] in KATEGORI_LABELS
