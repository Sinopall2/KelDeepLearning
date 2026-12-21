#!/usr/bin/env python
"""Unduh model ONNX int8 dari repo model Hugging Face Hub (dipakai saat build Render).

Variabel env:
    HF_TOKEN            token baca HF (wajib bila repo privat)
    HF_REPO_KATEGORI    mis. username/laporin-kategori-onnx
    HF_REPO_PRIORITAS   mis. username/laporin-prioritas-onnx
    HF_REVISION         opsional, default "main"

Hasil: models_onnx/indobert_B_kategori dan models_onnx/indobert_A_prioritas,
yaitu path default OnnxIndoBertPredictor.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from huggingface_hub import snapshot_download

ML_DIR = Path(__file__).resolve().parent
TARGETS = {
    "HF_REPO_KATEGORI": ML_DIR / "models_onnx" / "indobert_B_kategori",
    "HF_REPO_PRIORITAS": ML_DIR / "models_onnx" / "indobert_A_prioritas",
}
ALLOW = ["model.onnx", "config.json", "tokenizer.json", "tokenizer_config.json"]


def main() -> int:
    token = os.getenv("HF_TOKEN") or None
    revision = os.getenv("HF_REVISION") or "main"
    missing = [name for name in TARGETS if not os.getenv(name)]
    if missing:
        print(f"Env belum diisi: {', '.join(missing)}", file=sys.stderr)
        return 1

    for env_name, target in TARGETS.items():
        repo_id = os.environ[env_name]
        print(f"Mengunduh {repo_id} -> {target}")
        snapshot_download(
            repo_id=repo_id,
            repo_type="model",
            revision=revision,
            local_dir=str(target),
            allow_patterns=ALLOW,
            token=token,
        )
        lacking = [name for name in ("model.onnx", "config.json", "tokenizer.json")
                   if not (target / name).is_file()]
        if lacking:
            print(f"Berkas hilang di {repo_id}: {', '.join(lacking)}", file=sys.stderr)
            return 1
    print("Model ONNX siap.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
