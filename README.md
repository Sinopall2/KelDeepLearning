# AI Customer Service & Ticket Management

Website manajemen tiket keluhan transportasi berbahasa Indonesia dengan klasifikasi
kategori dan prioritas berbasis IndoBERT. Dibangun sebagai tugas besar; seluruh data demo
bersifat fiktif.

- **Web**: Next.js 16 (App Router) + TypeScript + Tailwind CSS + Prisma (PostgreSQL/Neon)
- **Layanan AI**: FastAPI + transformers + torch (lokal) atau ONNX Runtime int8 (produksi Render)
- **Tanpa Docker**: dua proses, satu perintah `npm run dev:all`

---

## Arsitektur

```mermaid
flowchart LR
    U[Browser] --> W[Next.js web :3000]
    W --> DB[(PostgreSQL / Neon)]
    W -->|POST /predict| M[FastAPI ml-service :8000]
    M --> K[IndoBERT kategori]
    M --> P[IndoBERT prioritas]
```

- `web/` menangani UI, autentikasi, route handler `/api/*`, dan database.
- `ml-service/` hanya menyediakan `POST /predict` dan `GET /health`; tidak mengakses database.
- Model dimuat **sekali** saat startup (singleton). Bila model tidak tersedia, layanan
  otomatis memakai mock dengan `is_mock=true` dan UI menampilkan lencana **MODE DEMO**.
- Alur tiket: `BARU → DIPROSES → SELESAI` atau `DITOLAK`. Prioritas AI selalu berstatus
  **saran**; admin menetapkan nilai final dan setiap koreksi dicatat untuk pelatihan ulang.
- **Portal publik**: warga tanpa login dapat mengirim keluhan lewat `/keluhan` dan mengecek status
  dengan kode + token lewat `/cek-status`. Hanya admin yang dapat melihat daftar tiket, dashboard,
  laporan, dan hasil AI.

Struktur singkat:

```
ai-ticket-system/
├── package.json              # npm run dev:all
├── scripts/
│   ├── dev-all.mjs           # menjalankan web + ml-service
│   └── regression_check.py   # uji regresi model vs Tahap 4
├── docs/                     # requirements, design, architecture, evaluation, testing
├── web/                      # Next.js, Prisma, Vitest, Playwright
└── ml-service/               # FastAPI, predictor, pytest, models/
```

---

## Prasyarat

| Kebutuhan | Versi disarankan |
|---|---|
| Node.js | 20+ (diuji pada 24.18.0) |
| npm | 10+ |
| Python | 3.11+ (diuji pada 3.14.3) |
| Google Chrome | Untuk Playwright (`channel: "chrome"`) |
| RAM | Minimal ±4 GB untuk dua model IndoBERT (±950 MB) |

---

## Cara menjalankan

### 1. Instal dependensi web

```bash
cd web
npm install
```

### 2. Siapkan Python dan layanan AI

```bash
cd ml-service
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Siapkan file `.env`

```bash
# dari root proyek
cp web/.env.example web/.env
cp ml-service/.env.example ml-service/.env
```

Di Windows PowerShell gunakan `Copy-Item web/.env.example web/.env` dan seterusnya.
Sesuaikan `AUTH_SECRET` bila diperlukan. Jangan commit file `.env`.

### 4. Siapkan database demo

Database memakai PostgreSQL. Cara termudah: buat project gratis di neon.tech (sebaiknya
branch `dev`), lalu isi `DATABASE_URL` (pooled) dan `DIRECT_URL` (direct) di `web/.env`.

```bash
cd web
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

Seed bersifat idempoten dan membuat ±50 tiket fiktif (termasuk 12 tiket warga), satu akun admin,
koreksi, serta pengaturan ambang confidence.

### 5. Jalankan aplikasi

Dari **root** proyek:

```bash
npm run dev:all
```

Perintah ini menjalankan ml-service (`http://127.0.0.1:8000`) dan web
(`http://localhost:3000`) sekaligus. Tekan `Ctrl+C` untuk menghentikan keduanya.

Alternatif dua terminal:

```bash
# Terminal 1
cd ml-service
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000

# Terminal 2
cd web
npm run dev
```

Buka `http://localhost:3000`. Halaman publik yang tersedia:

| Halaman | Alamat | Akses |
|---|---|---|
| Beranda publik | `/` | tanpa login |
| Sampaikan keluhan | `/keluhan` | tanpa login |
| Cek status tiket | `/cek-status` | tanpa login, butuh kode + token |
| Login admin | `/login` | akun admin |

Gunakan `localhost`, bukan `127.0.0.1`, agar resource dev Next.js tidak diblokir sebagai
lintas origin.

> Catatan Next.js 16: hanya satu server `next dev` per folder proyek. Hentikan server lama
> sebelum menjalankan yang baru.

---

## Variabel `.env`

### `web/.env`

| Variabel | Default | Keterangan |
|---|---|---|
| `DATABASE_URL` | — | String koneksi Postgres **pooled** (Neon: host `-pooler`) |
| `DIRECT_URL` | — | String koneksi Postgres **direct** untuk `prisma migrate` |
| `ML_SERVICE_API_KEY` | kosong | Dikirim sebagai header `X-API-Key`; sama dengan `ML_API_KEY` di ml-service |
| `ML_SERVICE_URL` | `http://localhost:8000` | Alamat ml-service. Gunakan `http://127.0.0.1:8000` bila IPv6 `::1` bermasalah |
| `ML_SERVICE_TIMEOUT_MS` | `8000` | Batas waktu tiap percobaan |
| `ML_SERVICE_RETRY` | `1` | Jumlah retry untuk timeout/jaringan/5xx |
| `CONFIDENCE_THRESHOLD` | `0.70` | Ambang kategori untuk penanda "Perlu Review" (dapat ditimpa `Setting` di database) |
| `AUTH_SECRET` | `ganti-di-produksi` | Rahasia sesi; wajib diganti di produksi |

### `ml-service/.env`

| Variabel | Default | Keterangan |
|---|---|---|
| `MODEL_KATEGORI_DIR` | `./models/indobert_B_kategori` | Model kategori produksi (split B) |
| `MODEL_PRIORITAS_DIR` | `./models/indobert_A_prioritas` | Model prioritas produksi |
| `MODEL_MAX_LENGTH` | `128` | Panjang token; seluruh teks uji < 128 token |
| `MODEL_BATCH_SIZE` | `16` | Ukuran batch inferensi |
| `MODEL_DEVICE` | `auto` | `auto`, `cpu`, atau `cuda` |
| `MODEL_VERSION` | `indobert_B_kategori+indobert_A_prioritas` | Label versi yang disimpan di tiket |
| `MODEL_BACKEND` | `torch` | `torch` (model asli fp32) atau `onnx` (int8 dari `models_onnx/`, tanpa torch) |
| `MODEL_THREADS` | otomatis | Jumlah thread ONNX Runtime (Render free: `1`) |
| `ML_API_KEY` | kosong | Bila diisi, `POST /predict` wajib header `X-API-Key` yang sama |
| `MOCK_MODE` | `auto` | `auto` (fallback bila model gagal), `always` (selalu mock), `never` (gagal keras) |
| `LOG_LEVEL` | `INFO` | Level log |
| `HOST` / `PORT` | `127.0.0.1` / `8000` | Alamat uvicorn |

---

## Menaruh model

Folder `ml-service/models/` **tidak di-commit** (ukurannya ±950 MB). Minta artefak dari
Model Engineer atau unduh dari penyimpanan tim (mis. Google Drive), lalu letakkan:

```
ml-service/models/
├── indobert_B_kategori/          # PRODUKSI kategori
│   ├── config.json
│   ├── model.safetensors         # ±474 MB
│   ├── tokenizer.json
│   └── tokenizer_config.json
└── indobert_A_prioritas/         # PRODUKSI prioritas
    ├── config.json
    ├── model.safetensors         # ±474 MB
    ├── tokenizer.json
    └── tokenizer_config.json
```

Folder opsional `indobert_A_kategori/` dan `baseline/` hanya untuk pembanding, bukan produksi.
Tanpa folder model, layanan tetap berjalan dalam mode mock (`MOCK_MODE=auto`).

---

## Akun demo

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@demo.local` | `Admin#2026` |

Tidak ada registrasi publik dan tidak ada akun warga. Warga cukup membuka `/keluhan`.
Password hanya untuk demo; jangan dipakai di produksi.

---

## Pengujian

```bash
# Web — unit & route handler
cd web
npm test

# Web — type check dan build
npx tsc --noEmit
npm run build

# Web — E2E (butuh Chrome; menulis tiket/koreksi ke database di DATABASE_URL)
npm run test:e2e

# Layanan AI
cd ml-service
.venv\Scripts\python.exe -m pytest -q

# Regresi model terhadap hasil Tahap 4 (ml-service harus hidup)
cd ml-service
.venv\Scripts\python.exe ..\scripts\regression_check.py
```

Hasil terakhir dan rincian kasus uji ada di
[`docs/testing/laporan_pengujian.md`](docs/testing/laporan_pengujian.md).

---

## Performa model

Angka berikut dikutip dari
[`docs/evaluation/tables/tabel_perbandingan_model.csv`](docs/evaluation/tables/tabel_perbandingan_model.csv):

| Eksperimen | Model | Accuracy | F1-Macro |
|---|---|---:|---:|
| B – Kategori (produksi) | IndoBERT | 0,7725 | **0,7778** |
| A – Prioritas (produksi) | IndoBERT | 0,4673 | **0,4828** |

Latensi resmi 50 prediksi per tiket di CPU: rata-rata **129,38 ms**, median 128,16 ms,
p95 156,71 ms (`docs/architecture/asumsi.md` §4.6).

---

## Keterbatasan yang diketahui

1. **Prioritas hanya saran AI.** F1-Macro 0,4828 dan kelas LOW/MEDIUM sering tertukar.
   Nilai final selalu ditetapkan admin; UI memberi label "Saran AI".
2. **Skor Skenario A 1,0 berasal dari data sintetis** dan tidak mencerminkan kemampuan
   generalisasi. Klaim akurasi yang berlaku adalah Skenario B kategori (0,7725 / 0,7778).
3. **Pola kesalahan kategori yang terpola** (Skenario B, 134 dari 589 salah):
   "bagasi rusak" → `KETEPATAN_WAKTU` (39 kasus), "proses boarding lambat" → `KEAMANAN`
   (45 kasus), "penolakan penumpang" → `INFORMASI_LAYANAN` (28) atau `KEAMANAN` (17).
   Karena itu ada ambang confidence, review manual, dan hint pola rawan.
4. **Empat kerentanan `npm audit` tingkat tinggi** (`@prisma/config`, `deepmerge-ts`,
   `effect`, `prisma`) belum diperbaiki. Perbaikan memerlukan upgrade mayor ke Prisma 7.10.1;
   saat ini dipakai Prisma 6.19.3. Risiko dinilai dapat diterima untuk demo lokal.
5. **E2E menulis data nyata ke database demo.** Jalankan `npm run db:seed` untuk
   mengembalikan data demo, atau gunakan database terpisah.
6. **Model besar dan CPU-only pada pengujian.** Mesin dengan RAM kecil atau tanpa model asli
   akan memakai mock (MODE DEMO) dan hasil prediksi tidak mewakili model produksi.
7. **Satu server dev per proyek.** Next.js 16 menolak `next dev` kedua pada folder yang sama.
8. **Rate limit portal publik disimpan di memori proses.** Batas 5 kiriman/10 menit dan
   20 cek status/10 menit per IP tidak dibagi antar-instance dan hilang saat server restart.
   Untuk produksi, gunakan penyimpanan bersama (mis. Redis) dan identifikasi IP dari proxy
   tepercaya.
9. **Token status hanya untuk tiket warga.** Tiket yang dibuat admin tidak memiliki
   `trackingToken`, sehingga tidak dapat dicek lewat portal publik. Token ditampilkan sekali
   dan tidak dimasukkan ke URL.

---

## Deploy

Panduan deploy gratis (Render untuk ml-service dengan ONNX int8, Neon untuk database, Vercel
untuk web) ada di [`docs/deploy.md`](docs/deploy.md).

---

## Dokumentasi

- Kebutuhan: [`docs/requirements/`](docs/requirements/)
- Desain: [`docs/design/`](docs/design/)
- Arsitektur & asumsi: [`docs/architecture/`](docs/architecture/)
- Evaluasi model (read-only): [`docs/evaluation/`](docs/evaluation/)
- Laporan pengujian: [`docs/testing/laporan_pengujian.md`](docs/testing/laporan_pengujian.md)
