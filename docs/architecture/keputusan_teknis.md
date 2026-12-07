# Keputusan Teknis — AI Customer Service & Ticket Management

Dokumen ini mencatat keputusan arsitektur yang menjadi acuan Fase 3–10.
Semua angka performa di sini dikutip dari `docs/evaluation/tables/tabel_perbandingan_model.csv`
dan `docs/evaluation/summary/kesimpulan_evaluasi.md`. Tidak ada angka yang dikarang.

Status: **diterima sebagai baseline** (dapat direvisi bila ada temuan baru di Fase 8).
Asumsi yang belum terverifikasi dicatat di `docs/architecture/asumsi.md`.

---

## 1. Ringkasan arsitektur

Dua proses, tanpa Docker:

```mermaid
flowchart LR
    U["Browser<br/>(admin / warga)"] -->|HTTPS| N["Next.js App Router<br/>web/<br/>(UI + Route Handlers)"]
    N -->|Prisma| D[("SQLite<br/>web/prisma/dev.db")]
    N -->|"POST /predict<br/>GET /health"| M["FastAPI<br/>ml-service/<br/>(satu proses)"]
    M --> K["IndoBERT kategori<br/>indobert_B_kategori"]
    M --> P["IndoBERT prioritas<br/>indobert_A_prioritas"]
    N -->|baca read-only| E["docs/evaluation/<br/>(tabel, confusion matrix,<br/>errors)"]
```

- **Satu-satunya komponen Python**: `ml-service/` (FastAPI + transformers + torch), hanya `/predict` dan `/health`, tidak mengakses database.
- **Web** memegang seluruh logika bisnis, autentikasi, otorisasi, penyimpanan tiket, audit log, dan laporan.
- **Model dimuat sekali** saat startup service (singleton), bukan per request.
- **Fallback**: bila service AI mati / model gagal dimuat, tiket tetap dapat dibuat dan diklasifikasi manual. UI menampilkan lencana **MODE DEMO** hanya untuk mock predictor; service yang mati ditampilkan sebagai **AI tidak tersedia**.

---

## 2. Stack dan alasan

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Web + API | Next.js (App Router) + TypeScript | Frontend dan Route Handlers `/api/*` dalam satu proyek; deploy sederhana; ekosistem React. |
| Styling | Tailwind CSS | Token desain konsisten (lihat `docs/design/design_tokens.md`); responsif cepat. |
| ORM | Prisma | Skema eksplisit, migrasi, seed; mudah pindah SQLite → PostgreSQL/MySQL. |
| Database | SQLite (`file:./dev.db`) | Tanpa instalasi server; cukup untuk demo. Skema dijaga portabel. |
| Grafik | Recharts | Komponen chart React ringan untuk dashboard & laporan. |
| Validasi | Zod | Validasi input API dan form dengan satu skema. |
| Auth | Sesi cookie + bcrypt | Hanya peran `admin` yang login; warga memakai portal publik tanpa akun. |
| Service AI | FastAPI + transformers + torch | Format model hasil fine-tuning adalah PyTorch/Hugging Face; CPU/GPU otomatis. |

Bahasa UI: **Indonesia**. Nama kelas, status, dan pesan galat juga berbahasa Indonesia.

---

## 3. Kontrak service AI (dibekukan untuk Fase 8)

`POST /predict`

```json
{
  "text": "Bagasi saya rusak setelah tiba di terminal.",
  "transport_mode": "PESAWAT"
}
```

Respons sukses:

```json
{
  "kategori": {
    "label": "KEAMANAN",
    "confidence": 0.91,
    "probabilities": { "FASILITAS": 0.01, "INFORMASI_LAYANAN": 0.02, "KEAMANAN": 0.91, "KENYAMANAN": 0.01, "KETEPATAN_WAKTU": 0.04, "PELAYANAN_PETUGAS": 0.01 }
  },
  "prioritas": {
    "label": "HIGH",
    "confidence": 0.55,
    "probabilities": { "HIGH": 0.55, "MEDIUM": 0.30, "LOW": 0.15 }
  },
  "model_version": "indobert_B_kategori@2026-xx + indobert_A_prioritas@2026-xx",
  "is_mock": false,
  "latency_ms": 1830
}
```

`GET /health` → status model kategori/prioritas, versi, device (`cpu`/`cuda`), dan `is_mock`.

Aturan klien (`web/src/lib/mlClient.ts`, dibuat Fase 8): timeout, retry 1×, error terklasifikasi
(`timeout`, `unavailable`, `invalid_response`). Kegagalan AI **tidak boleh** menggagalkan pembuatan tiket.

---

## 4. Pemilihan model produksi

Sumber: `docs/evaluation/tables/tabel_perbandingan_model.csv`.

| Eksperimen | Model | Accuracy | F1-Macro | Waktu inferensi (dtk) | Ukuran (MB) |
|---|---|---:|---:|---:|---:|
| A – Kategori | TF-IDF + SVM | 1.0000 | 1.0000 | 0.0437 | 0.02 |
| A – Kategori | BiLSTM | 1.0000 | 1.0000 | 0.7232 | 0.47 |
| A – Kategori | IndoBERT | 1.0000 | 1.0000 | 2.3980 | 475.42 |
| A – Prioritas | TF-IDF + SVM | 0.4984 | 0.4870 | 0.0679 | 0.07 |
| A – Prioritas | BiLSTM | 0.4820 | 0.4936 | 0.0147 | 0.47 |
| A – Prioritas | IndoBERT | 0.4673 | 0.4828 | 1.2598 | 475.42 |
| B – Kategori | TF-IDF + SVM | 0.6027 | 0.6071 | 0.1932 | 0.24 |
| B – Kategori | BiLSTM | 0.4805 | 0.4497 | 0.0484 | 1.03 |
| B – Kategori | IndoBERT | **0.7725** | **0.7778** | 1.2217 | 475.42 |

Keputusan:

1. **Kategori produksi = `ml-service/models/indobert_B_kategori/`** (skenario B).
   Skenario B lebih realistis: 261 `passenger_id` beririsan, tetapi 0 overlap `complaint_id`
   dan 0 overlap `complaint_text` (`docs/evaluation/audit/audit_data_split.csv`).
2. **Prioritas produksi = `ml-service/models/indobert_A_prioritas/`**, satu-satunya model prioritas
   yang tersedia. F1-Macro 0.4828 → **hanya saran AI**, tidak pernah menjadi keputusan otomatis.
3. `indobert_A_kategori` **tidak dipakai di produksi**; hanya pembanding/uji regresi.
4. Skor 1.0 pada Skenario A **bukan klaim akurasi dunia nyata** (data sintetis berbasis template).
   Angka ini hanya boleh muncul di panel Evaluasi Model dengan catatan eksplisit.

Catatan penting:

- Angka inferensi 1.2–2.4 dtk berasal dari pengukuran evaluasi; satuan/cara ukur belum jelas.
  Latensi per tiket **diukur ulang** di Fase 8 dan disimpan di `docs/evaluation/hasil_pengukuran_latensi.md`.
- Ukuran `model.safetensors` aktual: **474,75 MB** (kategori) dan **474,74 MB** (prioritas);
  total ±950 MB. RAM minimum yang disarankan: 4 GB.

---

## 5. Aturan bisnis inti

| Aturan | Nilai default | Sumber konfigurasi |
|---|---|---|
| Ambang confidence kategori → perlu review | `0.70` | `CONFIDENCE_THRESHOLD` / tabel `Setting` |
| Prioritas | selalu "Saran AI", dapat diubah admin | aturan tetap |
| Service AI gagal | tiket tersimpan, kategori/prioritas kosong, masuk antrean manual | aturan tetap |
| Nilai final saat tiket dibuat | `kategoriFinal`/`prioritasFinal` = nilai AI sebagai **nilai sementara**; `isReviewed=false`; `null` bila AI gagal | aturan tetap |
| Koreksi admin | disimpan di `Correction` (nilai AI vs final) | aturan tetap |
| Nilai final untuk dashboard/laporan | `kategoriFinal` / `prioritasFinal` + tampilkan cakupan review | aturan tetap |

Status tiket: `BARU → DIPROSES → SELESAI / DITOLAK` (lihat `docs/requirements/status_tiket.md`).
"Perlu Review" adalah **penanda review** (`isReviewed = false`), bukan status enum terpisah,
agar tidak ada dua sumber kebenaran. Tiket berstatus `BARU` dengan penanda ini tampil sebagai
**"Perlu Review"** di UI dan tetap berada di antrean.

**Semantik nilai sementara:** saat tiket dibuat, `kategoriFinal` dan `prioritasFinal` diisi nilai AI
agar dashboard/laporan langsung bermakna, tetapi `isReviewed=false` menandai bahwa nilai itu
belum dikonfirmasi manusia. UI tetap menampilkan prioritas sebagai "Saran AI" sampai admin
menyetujui/mengoreksi. Dashboard dan laporan wajib menampilkan cakupan review (mis. "38 dari 52
tiket sudah direview") agar nilai sementara tidak disalahartikan sebagai keputusan final.
Bila AI gagal, kedua field tetap `null` dan tiket masuk antrean manual.

---

## 6. Keputusan arsitektur (ADR ringkas)

| ID | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| ADR-01 | Dua proses tanpa Docker | Sesuai batasan tugas; lebih mudah dijalankan mahasiswa | Perlu dua terminal atau `npm run dev:all`; dokumentasi README wajib |
| ADR-02 | Next.js monolitik (UI + API) | Mengurangi jumlah service; tipe TypeScript dibagi | Route handler harus dijaga tipis; logika di `lib/` |
| ADR-03 | Prisma + SQLite | Tanpa instalasi DB; portabel | Hindari fitur SQLite-only; enum via string + validasi |
| ADR-04 | IndoBERT B untuk kategori, A untuk prioritas | Satu-satunya kombinasi produksi yang tersedia; B paling realistis | Ukuran besar; singleton + fallback wajib |
| ADR-05 | "Perlu Review" = `isReviewed=false`, bukan status baru | Menghindari state ganda; sesuai field Fase 7 | UI memetakan `BARU + !isReviewed` → badge "Perlu Review" |
| ADR-06 | Simpan probabilitas + `modelVersion` per prediksi | Audit, analisis koreksi, reproduksibilitas | `PredictionLog` dan `Ticket` menyimpan JSON/string versi |
| ADR-07 | Mock predictor hanya bila model tidak ada/gagal | Demo tetap jalan tanpa model 950 MB | UI wajib menampilkan **MODE DEMO**; `is_mock=true` |
| ADR-08 | Sesi cookie + bcrypt, peran `admin`; warga tanpa akun | Cukup untuk tugas; memisahkan portal publik dari area admin | Hash password (bcrypt); akun demo admin di seed; endpoint publik dibatasi |
| ADR-09 | Recharts + Zod | Ringan, umum, tervalidasi | Chart di client component; skema API di `lib/validation.ts` |
| ADR-10 | Panel evaluasi membaca CSV Tahap 4 | Angka tunggal sumber kebenaran | File read-only; jangan menyalin angka ke kode |
| ADR-11 | Petunjuk pola rawan (opsional) | Tiga pola kesalahan dominan di Skenario B | Hanya pengingat visual; tidak mengubah prediksi |
| ADR-12 | Tidak menampilkan klaim akurasi di UI operasional | Menghindari misleading | Akurasi hanya di panel evaluasi + catatan sintetis |
| ADR-13 | Portal publik terpisah dari area admin | Warga hanya butuh kirim keluhan dan cek status | Hanya `/`, `/keluhan`, `/cek-status`, `/login` yang publik; endpoint lain menolak tanpa sesi |
| ADR-14 | Token acak + rate limit in-memory untuk endpoint publik | Mencegah enumerasi dan spam tanpa infrastruktur tambahan | Token 24 byte; honeypot; batas 5/10 menit (kiriman) dan 20/10 menit (cek status); tidak dibagi antar-instance |

### ADR-11 — petunjuk pola rawan

Dari 134 kesalahan kategori IndoBERT (Skenario B), pola dominan:

- `KEAMANAN → KETEPATAN_WAKTU`: 39 kasus (antara lain "bagasi rusak")
- `KETEPATAN_WAKTU → KEAMANAN`: 45 kasus (antara lain "proses boarding lambat")
- `PELAYANAN_PETUGAS → INFORMASI_LAYANAN`: 28 kasus dan `PELAYANAN_PETUGAS → KEAMANAN`: 17 kasus
  (antara lain "penolakan penumpang")

Keputusan: bila teks mengandung frasa rawan tersebut, detail tiket menampilkan catatan
"**Pola rawan salah klasifikasi** — periksa kembali kategori" meskipun confidence ≥ 0.70.
Fitur ini berupa *hint* di UI, **bukan** perubahan label dan bukan pengganti ambang confidence.
Dapat dimatikan lewat `Setting` (`riskPatternHint`).

---

## 7. Konfigurasi lingkungan (rencana)

`web/.env`

```
DATABASE_URL="file:./dev.db"
ML_SERVICE_URL="http://localhost:8000"
ML_SERVICE_TIMEOUT_MS="8000"
ML_SERVICE_RETRY="1"
AUTH_SECRET="ganti-di-produksi"
CONFIDENCE_THRESHOLD="0.70"
```

`ml-service/.env`

```
MODEL_KATEGORI_DIR="./models/indobert_B_kategori"
MODEL_PRIORITAS_DIR="./models/indobert_A_prioritas"
MODEL_MAX_LENGTH="128"
MODEL_DEVICE="auto"
LOG_LEVEL="info"
```

Semua nilai di atas dapat diubah tanpa mengubah kode. Ambang confidence juga dapat diubah
admin lewat halaman Pengaturan (tabel `Setting`) pada fase berikutnya.

---

## 8. Batasan dan risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Prioritas tidak andal (F1-Macro ≈ 0.48) | Salah prioritas | Selalu "Saran AI"; tampilkan semua probabilitas; admin mengubah; laporan menghitung koreksi |
| Tiga pola kesalahan kategori | Salah kategori meski confidence tinggi | Ambang 0.70 + hint pola rawan + koreksi tersimpan |
| Model 950 MB, butuh RAM | Service gagal start di laptop kecil | Singleton, `low_cpu_mem_usage`, dokumentasi 4 GB, fallback manual |
| Data sintetis Skenario A | Klaim akurasi berlebihan | Skor 1.0 hanya di panel evaluasi dengan catatan |
| SQLite | Konkurensi tulis terbatas | Cocok untuk demo; skema siap pindah PostgreSQL |
| Tidak ada Docker | Setup manual | Skrip root `dev:all`, README langkah demi langkah |

---

## 9. Alternatif yang ditolak

- **Satu proses Python untuk semua** — memisahkan web dan ML lebih jelas, dan sesuai pembagian tim.
- **TF-IDF + SVM untuk produksi** — lebih kecil/cepat, tetapi F1 kategori B hanya 0.6071 vs 0.7778.
- **BiLSTM untuk kategori** — F1 B 0.4497, kalah jauh.
- **Prioritas otomatis** — performa semua model ≈ 0.48–0.49; tidak layak diotomasi.
- **Menyimpan model di Git** — melebihi batas 100 MB; gunakan `.gitignore` + distribusi terpisah.
- **Mock sebagai default** — hanya fallback; model asli wajib dicoba lebih dulu.

---

## 10. Rujukan

- `docs/evaluation/summary/kesimpulan_evaluasi.md`
- `docs/evaluation/tables/tabel_perbandingan_model.csv`
- `docs/evaluation/audit/audit_data_split.csv`
- `docs/evaluation/errors/errors_B_kategori_IndoBERT.csv`
- `docs/evaluation/errors/errors_A_prioritas_IndoBERT.csv`
- `docs/architecture/asumsi.md`
