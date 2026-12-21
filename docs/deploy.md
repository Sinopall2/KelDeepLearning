# Panduan Deploy Gratis: Render (ml-service) + Neon (database) + Vercel (web)

Semua layanan di bawah memakai paket gratis **tanpa kartu kredit/deposit**.

```
Warga/Admin ──► Vercel (web Next.js) ──► Neon Postgres
                       │
                       └─ X-API-Key ──► Render free (ml-service, ONNX int8)
                                              ▲
                                  build: unduh model dari HF Hub (repo model privat)
```

Alasan pemilihan dan dampaknya ke akurasi dicatat di `docs/architecture/asumsi.md`
(A-35 s.d. A-38).

---

## Langkah 0 — Siapkan model ONNX (sekali, di laptop)

Butuh folder `ml-service/models/` (model asli) dan venv ml-service.

```bash
ml-service/.venv/Scripts/python -m pip install -r ml-service/requirements-dev.txt
ml-service/.venv/Scripts/python scripts/export_onnx.py     # -> ml-service/models_onnx/
ml-service/.venv/Scripts/python scripts/verify_onnx.py     # cek kesetaraan + RAM
```

`verify_onnx.py` harus menunjukkan `token_mismatch: 0`, F1-Macro ONNX ≈ torch, dan
`rss_peak_mb` di bawah 450.

## Langkah 1 — Unggah model ONNX ke Hugging Face Hub (gratis)

Yang berbayar di Hugging Face hanya **Spaces**; repo **model** privat tetap gratis.

1. Buat akun di huggingface.co, lalu buat dua token di Settings → Access Tokens:
   - token **Write** untuk mengunggah dari laptop;
   - token **Read** untuk dipakai Render (lebih aman daripada token write).
2. Login dan unggah dua repo model privat:

```bash
ml-service/.venv/Scripts/hf auth login            # tempel token Write
ml-service/.venv/Scripts/hf upload <username>/laporin-kategori-onnx  ml-service/models_onnx/indobert_B_kategori  --repo-type model --private
ml-service/.venv/Scripts/hf upload <username>/laporin-prioritas-onnx ml-service/models_onnx/indobert_A_prioritas --repo-type model --private
```

Bila perintah `--private` ditolak, buat dulu repo-nya lewat situs (New → Model, pilih
Private), lalu ulangi `hf upload` tanpa `--private`.

## Langkah 2 — Database Neon

1. Daftar di neon.tech, buat project (region Singapore bila ada).
2. Di **Connection Details**, salin dua string:
   - **pooled** (host mengandung `-pooler`) → `DATABASE_URL`
   - **direct** (tanpa `-pooler`) → `DIRECT_URL`
3. Buat tabel dan data demo dari laptop (isi kedua variabel itu di `web/.env`):

```bash
cd web
npx prisma migrate deploy
npx prisma db seed
```

Untuk dev lokal, sebaiknya buat branch `dev` di Neon agar data produksi tidak tercampur.

## Langkah 3 — ml-service di Render free

1. Push repo ke GitHub (folder `models/` dan `models_onnx/` memang tidak ikut).
2. Daftar di render.com dengan akun GitHub.
3. **New → Blueprint**, pilih repo ini. Render membaca `render.yaml` dan membuat service
   `laporin-ml` (plan free, region Singapore, root `ml-service`).
4. Isi nilai rahasia yang diminta:

| Variabel | Isi |
|---|---|
| `HF_REPO_KATEGORI` | `<username>/laporin-kategori-onnx` |
| `HF_REPO_PRIORITAS` | `<username>/laporin-prioritas-onnx` |
| `HF_TOKEN` | token **Read** Hugging Face |
| `ML_API_KEY` | string acak panjang, mis. hasil `openssl rand -hex 32` |

   Variabel lain (`MODEL_BACKEND=onnx`, `MODEL_THREADS=1`, `MOCK_MODE=never`,
   `PYTHON_VERSION`) sudah diisi oleh `render.yaml`.

   Kalau tidak memakai Blueprint, buat **New → Web Service** dengan isian yang sama:
   Root Directory `ml-service`, Build Command
   `pip install -r requirements-onnx.txt && python download_models.py`, Start Command
   `uvicorn main:app --host 0.0.0.0 --port $PORT --workers 1`, Health Check Path `/health`,
   Instance Type **Free**, ditambah semua env di `render.yaml`.
5. Setelah deploy selesai, cek `https://laporin-ml.onrender.com/health` (nama bisa berbeda).
   Hasilnya harus `"status":"ok"` dan `"is_mock":false`.
6. Cek kunci API:

```bash
curl -X POST https://<url-render>/predict -H "Content-Type: application/json" \
     -d '{"text":"Kereta terlambat dua jam."}'                       # harus 401
curl -X POST https://<url-render>/predict -H "Content-Type: application/json" \
     -H "X-API-Key: <ML_API_KEY>" -d '{"text":"Kereta terlambat dua jam."}'  # harus 200
```

**Sifat paket gratis Render:** service tidur setelah 15 menit tanpa request dan butuh sekitar
1 menit untuk bangun. Selama itu keluhan tetap tersimpan tanpa hasil AI, dan admin bisa
menjalankan **analisis ulang**. Untuk demo/presentasi, buka `/health` beberapa menit
sebelumnya agar service sudah bangun.

## Langkah 4 — Web di Vercel

1. vercel.com → **Add New → Project**, import repo GitHub ini.
2. **Root Directory** = `web`.
3. **Build Command** = `prisma generate && prisma migrate deploy && next build`.
4. Environment Variables:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | string Neon **pooled** |
| `DIRECT_URL` | string Neon **direct** |
| `AUTH_SECRET` | string acak panjang (wajib di produksi) |
| `ML_SERVICE_URL` | `https://<url-render>` (tanpa `/` di akhir) |
| `ML_SERVICE_API_KEY` | sama persis dengan `ML_API_KEY` di Render |
| `ML_SERVICE_TIMEOUT_MS` | `20000` (CPU Render 0,1; cold start bisa lebih lama) |
| `ML_SERVICE_RETRY` | `1` |
| `CONFIDENCE_THRESHOLD` | `0.70` |

5. Klik **Deploy**.

## Langkah 5 — Cek hasil deploy

- `https://<url-render>/health` → `is_mock: false`, `device: "cpu (onnx-int8)"`.
- Login admin, buka `/analisis`, lalu analisis satu keluhan. Hasilnya harus dari model asli
  (bukan lencana **MODE DEMO**). Versi model tercatat `... (onnx-int8)`.
- Kirim keluhan dari beranda. Feed "Laporan warga terbaru" harus langsung terisi.
- Buka `/laporan`. Tabel evaluasi model harus tampil.
- Cari tiket dengan huruf besar/kecil berbeda (mis. `BUS` dan `bus`). Hasilnya harus sama.

## Pemecahan masalah

| Gejala | Penyebab umum |
|---|---|
| Build Render gagal di `download_models.py` | `HF_TOKEN`/nama repo salah, atau token tidak punya akses baca |
| Render: "Ran out of memory" | Pastikan `MODEL_BACKEND=onnx` dan `MODEL_THREADS=1`; jangan memasang `requirements.txt` (torch) |
| Analisis di web selalu gagal 401 | `ML_SERVICE_API_KEY` di Vercel tidak sama dengan `ML_API_KEY` di Render |
| Analisis pertama timeout | Render sedang bangun; tunggu ±1 menit lalu pakai analisis ulang |
| `prisma migrate deploy` gagal di Vercel | `DIRECT_URL` belum diisi atau memakai host `-pooler` |
