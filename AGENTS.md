# AGENTS.md — AI Customer Service & Ticket Management (Tahap 5: System Engineer)

Aturan tetap untuk proyek ini. Tugas rinci per fase ada di `docs/PROMPT_SYSTEM_ENGINEER_TAHAP5.md`.

## Stack
- `web/`: Next.js (App Router) + TypeScript + Tailwind + Prisma (SQLite default). Bahasa UI: Indonesia.
- `ml-service/`: satu-satunya bagian Python (FastAPI + transformers + torch). Hanya `/predict` dan `/health`.
- Tanpa Docker kecuali diminta.

## Peran
- **ADMIN**: login; akses penuh (tiket, koreksi, status, dashboard, laporan, AI, pengaturan).
- **WARGA**: tanpa login; hanya `/`, `/keluhan`, `/cek-status`. Tidak ada akun/baris `User` untuk warga.

## Model produksi
- Kategori: `ml-service/models/indobert_B_kategori/`
- Prioritas: `ml-service/models/indobert_A_prioritas/` (hanya "Saran AI", F1-Macro ≈ 0.48)
- Preprocessing inferensi harus identik dengan `ml-service/reference/text_models.py`.

## Aturan
- Read-only: `docs/evaluation/`, `data/splits/`, `ml-service/models/`.
- Jangan commit `ml-service/models/` dan `data/` (file besar).
- Jangan mengarang angka performa; kutip dari `docs/evaluation/tables/tabel_perbandingan_model.csv`.
- Skor 1.0 Skenario A berasal dari data sintetis; jangan dipakai sebagai klaim akurasi.
- Kerjakan satu fase per sesi, uji, lalu commit (`feat:`, `docs:`, `test:`). Asumsi dicatat di `docs/architecture/asumsi.md`.
