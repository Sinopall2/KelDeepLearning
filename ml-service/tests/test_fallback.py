import pytest

from predictor import MockPredictor, build_predictor


def test_missing_models_fall_back_to_mock(monkeypatch, tmp_path):
    monkeypatch.setenv("MODEL_KATEGORI_DIR", str(tmp_path / "tidak-ada-kategori"))
    monkeypatch.setenv("MODEL_PRIORITAS_DIR", str(tmp_path / "tidak-ada-prioritas"))
    monkeypatch.setenv("MOCK_MODE", "auto")
    predictor = build_predictor()
    assert isinstance(predictor, MockPredictor)
    assert predictor.is_mock is True
    assert predictor.reason is not None
    assert "tidak ditemukan" in predictor.reason.lower()


def test_mock_mode_always_skips_model_loading(monkeypatch, tmp_path):
    monkeypatch.setenv("MODEL_KATEGORI_DIR", str(tmp_path / "x"))
    monkeypatch.setenv("MODEL_PRIORITAS_DIR", str(tmp_path / "y"))
    predictor = build_predictor(mock_mode="always")
    assert isinstance(predictor, MockPredictor)
    assert predictor.health()["status"] == "degraded"
    assert predictor.health()["is_mock"] is True


def test_mock_mode_never_raises(monkeypatch, tmp_path):
    monkeypatch.setenv("MODEL_KATEGORI_DIR", str(tmp_path / "x"))
    monkeypatch.setenv("MODEL_PRIORITAS_DIR", str(tmp_path / "y"))
    with pytest.raises(FileNotFoundError):
        build_predictor(mock_mode="never")
