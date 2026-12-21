import pytest
from fastapi.testclient import TestClient

from main import create_app
from predictor import KATEGORI_LABELS, PRIORITAS_LABELS, MockPredictor


@pytest.fixture(autouse=True)
def _no_api_key_by_default(monkeypatch):
    # Pastikan .env lokal yang berisi ML_API_KEY tidak memengaruhi tes kontrak.
    monkeypatch.delenv("ML_API_KEY", raising=False)


@pytest.fixture()
def client():
    app = create_app(predictor=MockPredictor(reason="test client"))
    with TestClient(app) as test_client:
        yield test_client


def test_health_reports_degraded_mock(client):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "degraded"
    assert body["is_mock"] is True
    assert body["device"]
    assert body["max_length"] == 128
    assert body["models"]["kategori"]["mode"] == "mock"
    assert body["models"]["prioritas"]["loaded"] is False
    assert "test client" in body["fallback_reason"]


def test_predict_contract(client):
    response = client.post(
        "/predict",
        json={"text": "Bagasi saya rusak setelah tiba di terminal.", "transport_mode": "PESAWAT"},
    )
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"kategori", "prioritas", "model_version", "is_mock", "latency_ms"}
    assert body["is_mock"] is True
    assert body["kategori"]["label"] in KATEGORI_LABELS
    assert body["prioritas"]["label"] in PRIORITAS_LABELS
    assert body["kategori"]["confidence"] == pytest.approx(
        max(body["kategori"]["probabilities"].values()), abs=1e-4
    )
    assert body["prioritas"]["confidence"] == pytest.approx(
        max(body["prioritas"]["probabilities"].values()), abs=1e-4
    )
    assert body["latency_ms"] >= 0


def test_predict_without_transport_mode(client):
    response = client.post("/predict", json={"text": "Petugas loket tidak ramah."})
    assert response.status_code == 200
    assert response.json()["prioritas"]["label"] in PRIORITAS_LABELS


@pytest.mark.parametrize("payload", [{}, {"text": ""}, {"text": "   "}])
def test_predict_rejects_missing_or_empty_text(client, payload):
    response = client.post("/predict", json=payload)
    assert response.status_code == 422


def test_predict_rejects_text_over_limit(client):
    response = client.post("/predict", json={"text": "a" * 2001})
    assert response.status_code == 422


def test_predict_rejects_unknown_fields_type(client):
    response = client.post("/predict", json={"text": "Keluhan", "transport_mode": 123})
    assert response.status_code == 422


def test_predict_requires_api_key_when_configured(client, monkeypatch):
    monkeypatch.setenv("ML_API_KEY", "rahasia-uji")
    payload = {"text": "Kereta terlambat dua jam."}

    assert client.post("/predict", json=payload).status_code == 401
    assert (
        client.post("/predict", json=payload, headers={"X-API-Key": "salah"}).status_code
        == 401
    )
    ok = client.post("/predict", json=payload, headers={"X-API-Key": "rahasia-uji"})
    assert ok.status_code == 200


def test_health_open_even_with_api_key(client, monkeypatch):
    monkeypatch.setenv("ML_API_KEY", "rahasia-uji")
    assert client.get("/health").status_code == 200


def test_predict_open_when_api_key_empty(client, monkeypatch):
    monkeypatch.setenv("ML_API_KEY", "")
    response = client.post("/predict", json={"text": "Kereta terlambat dua jam."})
    assert response.status_code == 200


def test_predict_rejects_overlong_transport_mode(client):
    response = client.post(
        "/predict",
        json={"text": "Bus terlambat lebih dari satu jam.", "transport_mode": "X" * 51},
    )
    assert response.status_code == 422
