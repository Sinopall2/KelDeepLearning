import pytest

from predictor import KATEGORI_LABELS, PRIORITAS_LABELS, MockPredictor


@pytest.fixture()
def mock():
    return MockPredictor(reason="unit test")


def test_mock_contract_and_probabilities(mock):
    result = mock.predict("Bagasi saya rusak setelah tiba di terminal.", "PESAWAT")
    assert result["is_mock"] is True
    assert result["model_version"] == "mock-keyword-v1"
    assert result["kategori"]["label"] in KATEGORI_LABELS
    assert result["prioritas"]["label"] in PRIORITAS_LABELS
    assert 0.0 <= result["kategori"]["confidence"] <= 1.0
    assert abs(sum(result["kategori"]["probabilities"].values()) - 1.0) < 1e-5
    assert abs(sum(result["prioritas"]["probabilities"].values()) - 1.0) < 1e-5
    assert result["latency_ms"] >= 0


def test_mock_keywords_category_and_priority(mock):
    kategori = mock.predict("Bagasi saya rusak setelah tiba.")["kategori"]["label"]
    prioritas = mock.predict("Bagasi saya rusak setelah tiba.")["prioritas"]["label"]
    assert kategori == "KEAMANAN"
    assert prioritas == "HIGH"

    result = mock.predict("Bus terlambat dan saya menunggu lama.")
    assert result["kategori"]["label"] == "KETEPATAN_WAKTU"
    assert result["prioritas"]["label"] == "MEDIUM"


def test_mock_unknown_text_defaults_to_low_priority(mock):
    result = mock.predict("Tolong tindak lanjuti laporan ini.")
    assert result["prioritas"]["label"] == "LOW"
    assert result["kategori"]["label"] in KATEGORI_LABELS


def test_mock_ignores_transport_mode(mock):
    text = "Pengemudi menolak mengangkut penumpang."
    first = mock.predict(text, "ANGKOT")
    second = mock.predict(text, "KAPAL")
    assert first["kategori"] == second["kategori"]
    assert first["prioritas"] == second["prioritas"]


@pytest.mark.parametrize("text", ["", "   ", "\n\t"])
def test_mock_rejects_empty_text(mock, text):
    with pytest.raises(ValueError):
        mock.predict(text)
