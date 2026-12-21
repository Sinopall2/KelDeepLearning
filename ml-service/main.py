"""FastAPI service untuk klasifikasi keluhan transportasi.

Hanya dua endpoint publik:
    POST /predict  -> kategori + prioritas + confidence
    GET  /health   -> status model, versi, device, is_mock

Jalankan dari folder ml-service:
    uvicorn main:app --host 127.0.0.1 --port 8000
"""

from __future__ import annotations

import logging
import os
import secrets
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from predictor import build_predictor

ML_DIR = Path(__file__).resolve().parent
load_dotenv(ML_DIR / ".env")

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("ml-service")

APP_VERSION = "1.0.0"


class PredictRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    transport_mode: str | None = Field(default=None, max_length=50)


class TaskResult(BaseModel):
    label: str
    confidence: float = Field(ge=0.0, le=1.0)
    probabilities: dict[str, float]


class PredictResponse(BaseModel):
    kategori: TaskResult
    prioritas: TaskResult
    model_version: str
    is_mock: bool
    latency_ms: float = Field(ge=0.0)


class ModelHealth(BaseModel):
    mode: str
    loaded: bool
    path: str | None = None
    labels: list[str] | None = None


class HealthResponse(BaseModel):
    status: str
    service: str
    is_mock: bool
    model_version: str
    device: str
    max_length: int
    models: dict[str, ModelHealth]
    fallback_reason: str | None = None


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    """Wajibkan header X-API-Key bila env ML_API_KEY diisi (produksi).

    Bila ML_API_KEY kosong (dev lokal/pengujian), endpoint tetap terbuka.
    """
    expected = os.getenv("ML_API_KEY", "").strip()
    if not expected:
        return
    if not x_api_key or not secrets.compare_digest(x_api_key.encode(), expected.encode()):
        raise HTTPException(status_code=401, detail="Kunci API tidak valid.")


def create_app(predictor: Any | None = None) -> FastAPI:
    """Factory agar pengujian dapat menyuntikkan MockPredictor."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.predictor = predictor if predictor is not None else build_predictor()
        health = app.state.predictor.health()
        logger.info(
            "Startup selesai: is_mock=%s device=%s version=%s",
            health["is_mock"],
            health["device"],
            health["model_version"],
        )
        if health["is_mock"]:
            logger.warning("MODE DEMO aktif: %s", health.get("fallback_reason"))
        yield
        app.state.predictor = None

    app = FastAPI(
        title="AI Ticket — ML Service",
        description="Klasifikasi kategori dan prioritas keluhan transportasi (IndoBERT).",
        version=APP_VERSION,
        lifespan=lifespan,
    )

    @app.get("/health", response_model=HealthResponse)
    def health() -> dict[str, Any]:
        predictor_instance = getattr(app.state, "predictor", None)
        if predictor_instance is None:
            raise HTTPException(status_code=503, detail="Service belum siap.")
        return predictor_instance.health()

    @app.post(
        "/predict",
        response_model=PredictResponse,
        dependencies=[Depends(require_api_key)],
    )
    def predict(payload: PredictRequest) -> dict[str, Any]:
        predictor_instance = getattr(app.state, "predictor", None)
        if predictor_instance is None:
            raise HTTPException(status_code=503, detail="Service belum siap.")
        try:
            return predictor_instance.predict(payload.text, payload.transport_mode)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except Exception as exc:  # noqa: BLE001
            logger.exception("Prediksi gagal: %s", exc)
            raise HTTPException(
                status_code=503,
                detail="Prediksi gagal. Silakan coba lagi atau isi klasifikasi manual.",
            ) from exc

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", "8000")),
    )
