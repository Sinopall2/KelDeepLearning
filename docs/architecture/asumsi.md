# Asumsi dan Hasil Verifikasi

Semua asumsi yang diambil karena informasi tidak tersedia dicatat di sini.
Asumsi bertanda **Perlu verifikasi** wajib diuji ulang di Fase 8 (integrasi model).
Jangan mengubah isi `docs/evaluation/`, `data/splits/`, atau `ml-service/models/`.

Tanggal pencatatan: 5 Desember 2026 (Fase 1).
Pembaruan: 5 Desember 2026 — hasil verifikasi Fase 8 (Bagian 4) dan implementasi web Fase 7–8 (Bagian 5).
Pembaruan: 6 Desember 2026 — integrasi prediksi AI ke tiket, Fase 9 (Bagian 6).

---

## 1. Verifikasi artefak model (dilakukan sekarang)

Pemeriksaan read-only terhadap `config.json` dan header `model.safetensors`.

| Hal | Temuan | Bukti |
|---|---|---|
| `id2label` kategori | 6 label: `FASILITAS, INFORMASI_LAYANAN, KEAMANAN, KENYAMANAN, KETEPATAN_WAKTU, PELAYANAN_PETUGAS` (indeks 0–5) | `models/indobert_B_kategori/config.json` |
| `id2label` prioritas | 3 label: `HIGH, LOW, MEDIUM` (indeks 0–2) | `models/indobert_A_prioritas/config.json` |
| Jumlah keluaran classifier kategori | **6** | `classifier.weight` berbentuk `[6, 768]`, `classifier.bias` `[6]` |
| Jumlah keluaran classifier prioritas | **3** | `classifier.weight` berbentuk `[3, 768]`, `classifier.bias` `[3]` |
| Field `_num_labels` di config | **5** pada kedua model — **stale/tidak konsisten** | Lihat A-01 |
| Ukuran `model.safetensors` | kategori **474,75 MB**, prioritas **474,74 MB** | Pengukuran filesystem |
| `max_position_embeddings` | 512 | kedua `config.json` |
| `do_lower_case` tokenizer | `true` | `tokenizer_config.json` |
| Arsitektur | `BertForSequenceClassification` | `config.json` |

Urutan label di `id2label` **sama** dengan urutan pada confusion matrix Tahap 4
(kategori: FASILITAS → PELAYANAN_PETUGAS; prioritas: HIGH → LOW → MEDIUM).
Ini menjadi dasar pemetaan indeks → label di `predictor.py`.

---

## 2. Daftar asumsi

### A-01 — Jumlah label mengikuti `id2label`, bukan `_num_labels`

- **Asumsi**: model kategori memiliki 6 kelas dan prioritas 3 kelas.
- **Dasar**: `_num_labels` bernilai 5 pada kedua config (kemungkinan sisa konfigurasi awal),
  sedangkan `id2label`/`label2id` berisi 6 dan 3 label. Header safetensors membuktikan
  dimensi classifier 6 dan 3.
- **Dampak**: `predictor.py` wajib memakai `model.config.id2label` dan memvalidasi
  `len(id2label)` terhadap bentuk `classifier.weight`; jangan memakai `_num_labels`.
- **Status**: **Terverifikasi penuh di Fase 8** — `num_labels` efektif 6/3, metrik uji
  sama persis dengan tabel evaluasi (lihat Bagian 4.1).

### A-02 — Panjang token maksimum inferensi = 128

- **Asumsi**: gunakan `max_length = 128` token.
- **Dasar**: `tokenizer_config.json` berisi `model_max_length` = 1e36 (nilai sentinel, tidak berguna).
  `max_position_embeddings` = 512. Teks keluhan pada `data/splits/` pendek:
  panjang karakter maksimum 256 (train) dan 245 (test B), persentil ke-95 ≈ 216–219 karakter.
  Dengan tokenizer IndoBERT, 128 token memberi ruang lebih dari cukup.
- **Dampak**: nilai disimpan di `MODEL_MAX_LENGTH`; harus sama untuk kategori dan prioritas.
- **Status**: **Terverifikasi Fase 8** — teks uji maksimum hanya **38 token**
  (p95 = 35, 0 dari 1.201 teks melebihi 128 token), sehingga 128 tidak memotong teks apa pun
  dan metrik evaluasi reprodusibel persis. Skrip pelatihan tidak ditemukan; 128 tetap dipakai
  sebagai batas aman. Lihat Bagian 4.2.

### A-03 — Input model hanya `complaint_text`

- **Asumsi**: kedua model menerima teks keluhan saja; `transport_mode` tidak diumpankan ke model
  (hanya disimpan sebagai metadata tiket dan filter).
- **Dasar**: `issue_type` tidak tersedia saat tiket nyata masuk, sehingga model produksi tidak boleh
  bergantung padanya. Tidak ada skrip pelatihan di repo untuk memastikan apakah `transport_mode`
  ikut digabung. Header `data/splits/*.csv` memuat `complaint_text`, `transport_mode`, dan `issue_type`.
- **Dampak**: `POST /predict` menerima `transport_mode` opsional untuk dicatat, tetapi predictor
  hanya memakai `text` sampai terbukti sebaliknya.
- **Status**: **Terverifikasi Fase 8** — dengan hanya `complaint_text`, kedua model menghasilkan
  Accuracy/F1-Macro yang sama persis dengan tabel evaluasi (589 dan 612 baris). Artinya model
  tidak membutuhkan `issue_type` maupun `transport_mode` untuk mereproduksi hasil uji.
  Lihat Bagian 4.3.

### A-04 — Preprocessing IndoBERT memakai tokenizer Hugging Face apa adanya

- **Asumsi**: teks IndoBERT tidak melalui regex `tokenize()` milik BiLSTM; gunakan
  `AutoTokenizer.from_pretrained(dir)` (`do_lower_case=true`), `truncation=True`, `max_length` sesuai A-02.
- **Dasar**: `ml-service/reference/text_models.py` adalah sumber kebenaran untuk BiLSTM/SVM
  (regex `[a-z0-9]+(?:-[a-z0-9]+)*`, lowercase). IndoBERT memiliki tokenizer sendiri;
  menerapkan regex BiLSTM sebelum tokenizer BERT justru berisiko mengubah distribusi teks.
- **Dampak**: fungsi preprocessing di `ml-service` dipisah: jalur BERT vs jalur BiLSTM.
  Jangan "menulis ulang" normalisasi tanpa bukti.
- **Status**: **Terverifikasi Fase 8** — teks mentah + `AutoTokenizer` (tanpa regex BiLSTM)
  mereproduksi Accuracy/F1-Macro persis. Lihat Bagian 4.1–4.2.

### A-05 — "Perlu Review" adalah penanda, bukan status enum

- **Asumsi**: enum status tetap `BARU`, `DIPROSES`, `SELESAI`, `DITOLAK`.
  Tiket dengan `isReviewed=false` (mis. confidence < 0.70) ditampilkan sebagai badge
  **"Perlu Review"** selama statusnya `BARU`.
- **Dasar**: field Fase 7 memisahkan `status` dan `isReviewed`; menghindari dua sumber kebenaran.
- **Dampak**: dashboard menghitung "perlu review" dari `isReviewed=false AND status='BARU'`.
- **Status**: keputusan desain, bukan asumsi teknis.

### A-06 — Ambang confidence kategori default 0.70

- **Asumsi**: kategori dengan confidence < 0.70 → `isReviewed=false` + badge "Perlu Review".
- **Dasar**: nilai default pada prompt Fase 9. Dapat diubah lewat `CONFIDENCE_THRESHOLD` / `Setting`.
- **Dampak**: tidak ada keputusan otomatis untuk prioritas; prioritas tidak memakai ambang ini.
- **Status**: ditetapkan prompt; nilai final dapat dikalibrasi setelah data produksi terkumpul.

### A-07 — Prioritas selalu saran, tanpa ambang otomatis

- **Asumsi**: label prioritas AI tidak pernah menjadi `prioritasFinal` tanpa persetujuan admin.
- **Dasar**: F1-Macro prioritas hanya 0,4828–0,4936 (Accuracy 0,4673–0,4984) pada semua model; kelas LOW/MEDIUM sering tertukar
  (128 `MEDIUM→LOW` dan 88 `LOW→MEDIUM` pada 326 kesalahan IndoBERT).
- **Dampak**: UI menampilkan chip "Saran AI" dan disclaimer; dashboard/laporan memakai nilai final.
- **Status**: keputusan desain wajib.

### A-08 — Petunjuk pola rawan bersifat opsional dan tidak mengubah label

- **Asumsi**: frasa "bagasi rusak", "proses boarding lambat", "penolakan penumpang" memicu hint
  "Pola rawan salah klasifikasi".
- **Dasar**: 39 + 45 + 28 + 17 kesalahan terpola dari total 134 kesalahan kategori IndoBERT (Skenario B).
- **Dampak**: hanya elemen UI; dapat dimatikan lewat `Setting`; bukan model baru dan bukan aturan label.
- **Status**: rekomendasi desain; dievaluasi manfaatnya setelah ada data koreksi nyata.

### A-09 — `docs/evaluation/README.md` tidak ada

- **Asumsi**: struktur evaluasi mengikuti `docs/PROMPT_SYSTEM_ENGINEER_TAHAP5.md`; README tidak wajib
  untuk menjalankan sistem.
- **Dasar**: folder `docs/evaluation/` hanya berisi `summary/`, `tables/`, `audit/`, `figures/`, `errors/`.
- **Dampak**: tidak ada yang dibuat/diubah di folder read-only tersebut.
- **Status**: dicatat, tidak menghambat.

### A-10 — `tabel_perbandingan_model.xlsx` dianggap duplikat CSV

- **Asumsi**: angka pada XLSX identik dengan CSV; sistem hanya membaca CSV.
- **Dasar**: nama berkas dan isi CSV sudah lengkap untuk 9 baris eksperimen; XLSX tidak dapat diparse
  di lingkungan ini karena `openpyxl` tidak terpasang, dan tidak perlu ditambahkan hanya untuk membaca data ganda.
- **Dampak**: panel Evaluasi Model membaca CSV sebagai satu-satunya sumber.
- **Status**: **Perlu verifikasi** manual bila ada keraguan; jangan mengubah XLSX.

### A-11 — Auth sederhana dengan akun seed

- **Asumsi**: sesi cookie bertanda tangan + hash password; hanya peran `admin` yang memiliki akun;
  akun demo fiktif `admin@demo.local` dengan password yang hanya untuk demo. Warga memakai portal
  publik tanpa akun.
- **Dasar**: prompt mengizinkan auth sederhana; kebutuhan baru memisahkan admin (login) dan warga
  (tanpa login).
- **Dampak**: tidak ada registrasi publik dan tidak ada akun warga; warga hanya dapat mengirim
  keluhan dan mengecek status tiketnya sendiri.
- **Status**: ditetapkan; detail di `docs/requirements/peran_dan_hak_akses.md`.

### A-12 — Zona waktu dan format tanggal

- **Asumsi**: zona waktu `Asia/Jakarta` (WIB), format tampilan `dd MMM yyyy HH:mm` dalam bahasa Indonesia.
- **Dasar**: aplikasi berbahasa Indonesia; tidak ada zona waktu pada dataset.
- **Dampak**: agregasi harian dashboard/laporan memakai batas hari WIB.
- **Status**: asumsi; mudah diubah lewat konfigurasi.

### A-13 — Kode tiket

- **Asumsi**: format `TKT-YYYYMMDD-NNNN` (contoh `TKT-20261205-0001`), unik, dibuat server.
- **Dasar**: tidak ada format pada dataset (dataset memakai `ITC-xxxx`).
- **Dampak**: seed demo memakai kode fiktif; jangan memakai `ITC-` agar tidak tertukar dengan data evaluasi.
- **Status**: asumsi.

### A-14 — Data seed sepenuhnya fiktif

- **Asumsi**: nama penumpang, nomor kontak, dan isi keluhan seed adalah fiktif.
- **Dasar**: aturan proyek melarang data pribadi sungguhan.
- **Dampak**: teks keluhan boleh diadaptasi dari pola dataset, tetapi identitas tidak boleh nyata.
- **Status**: wajib dipatuhi.

### A-15 — Kecocokan artefak model dengan angka Tahap 4

- **Asumsi**: model di folder produksi adalah model yang menghasilkan angka Tahap 4.
- **Dasar**: belum ada `predictor.py`; verifikasi penuh membutuhkan pemuatan model dan inferensi.
- **Target verifikasi**:
  - Kategori B IndoBERT: Accuracy **0.7725**, F1-Macro **0.7778** pada `skenarioB_test.csv`.
  - Prioritas A IndoBERT: Accuracy **0.4673**, F1-Macro **0.4828** pada `skenarioA_test.csv`.
- **Dampak**: bila tidak cocok, **jangan lanjut**; laporkan ke Model Engineer.
- **Status**: **Terverifikasi Fase 8** — kedua angka cocok sampai 4 desimal
  (kategori 0,7725 / 0,7778; prioritas 0,4673 / 0,4828). Lihat Bagian 4.1.

### A-16 — Inisialisasi Git dan `.gitignore`

- **Asumsi**: repositori proyek belum memiliki `.git`; commit Fase 1–2 dilakukan setelah
  `.gitignore` dibuat (mengecualikan `ml-service/models/`, `data/`, `.venv/`, `node_modules/`, `.env`).
- **Dasar**: `git status` mengembalikan "not a git repository".
- **Dampak**: commit dibuat lokal, tanpa remote.
- **Status**: selesai — repo diinisialisasi, commit Fase 1–2 dibuat, model/data di-ignore.

### A-17 — Nilai final sementara diisi dari AI saat tiket dibuat

- **Asumsi**: `kategoriFinal` dan `prioritasFinal` diisi nilai AI saat pembuatan tiket, tetapi
  `isReviewed=false` dan UI memberi label "Sementara · Saran AI" sampai admin menyetujui/mengoreksi.
- **Dasar**: dashboard/laporan membutuhkan nilai untuk agregasi sejak tiket masuk; memisahkan
  `kategoriAi`/`prioritasAi` (tidak berubah) dari field final (dapat berubah) tetap menjaga audit.
- **Dampak**: laporan wajib menampilkan cakupan review; nilai sementara tidak boleh disebut
  "keputusan final". Bila AI gagal, field final tetap `null`.
- **Status**: keputusan desain; dapat ditinjau di Fase 7.

---

## 3. Asumsi yang masih terbuka (ringkas)

| ID | Asumsi | Status |
|---|---|---|
| A-02 | `max_length = 128` | Terverifikasi Fase 8 (maks. 38 token, metrik persis) |
| A-03 | Input hanya `complaint_text` | Terverifikasi Fase 8 (metrik persis) |
| A-04 | Preprocessing = tokenizer HF apa adanya | Terverifikasi Fase 8 (metrik persis) |
| A-10 | XLSX = CSV | Terbuka; tidak menghambat (CSV dipakai) |
| A-15 | Artefak model = angka Tahap 4 | Terverifikasi Fase 8 (persis 4 desimal) |

Tidak ada asumsi teknis model yang masih menghambat Fase 9.
A-10 hanya berlaku untuk panel evaluasi web, bukan untuk service AI.

---

## 4. Hasil verifikasi Fase 8 (5 Desember 2026)

Dijalankan **sebelum** `predictor.py` ditulis, memakai skrip independen
`ml-service/tests/verify_models.py` yang memuat model langsung dengan `transformers`
(tidak memakai kode produksi). Lingkungan: Python 3.14.3, torch 2.15.0+cpu,
transformers 5.26.0, CPU (tanpa CUDA), 12 logical core, RAM 16 GB.

### 4.1 Verifikasi 1 — label, jumlah kelas, dan metrik uji

| Model | `id2label` | `_num_labels` (config) | `num_labels` efektif | Bentuk classifier | n uji |
|---|---|---|---:|---|---:|
| Kategori B | 6 label (FASILITAS … PELAYANAN_PETUGAS) | 5 (stale) | **6** | `[6, 768]` | 589 |
| Prioritas A | 3 label (HIGH, LOW, MEDIUM) | 5 (stale) | **3** | `[3, 768]` | 612 |

Label **tidak generik**, sehingga tidak perlu pemetaan alfabet manual. `_num_labels=5`
diabaikan oleh Hugging Face karena `id2label` yang menentukan; `num_labels` efektif 6/3
dan cocok dengan bentuk classifier. `predictor.py` juga memvalidasi ulang hal ini.

Hasil inferensi pada data uji (teks mentah, `max_length=128`, batch 16):

| Eksperimen | Accuracy aktual | F1-Macro aktual | Accuracy tabel | F1-Macro tabel | Cocok |
|---|---:|---:|---:|---:|---|
| B – Kategori (IndoBERT) | **0,7725** | **0,7778** | 0,7725 | 0,7778 | ✅ |
| A – Prioritas (IndoBERT) | **0,4673** | **0,4828** | 0,4673 | 0,4828 | ✅ |

F1 per kelas (pendukung diagnosis):

| Kategori | F1 | | Prioritas | F1 |
|---|---:|---|---|---:|
| FASILITAS | 1,0000 | | HIGH | 0,5635 |
| INFORMASI_LAYANAN | 0,8667 | | LOW | 0,4444 |
| KEAMANAN | 0,6294 | | MEDIUM | 0,4405 |
| KENYAMANAN | 1,0000 | | | |
| KETEPATAN_WAKTU | 0,5227 | | | |
| PELAYANAN_PETUGAS | 0,6479 | | | |

Kesimpulan: artefak di `ml-service/models/` **adalah** model yang menghasilkan angka
Tahap 4. Tidak ada indikasi salah pasang label atau preprocessing. Lanjut.

### 4.2 Verifikasi 2 — panjang token maksimum

| Pemeriksaan | Hasil |
|---|---|
| `tokenizer_config.json` → `model_max_length` | `1000000000000000019884624838656` (sentinel, tidak dapat dipakai) |
| `config.json` → `max_position_embeddings` | 512 |
| Skrip pelatihan di repo | Tidak ada |
| Panjang token `skenarioB_test.csv` (589 teks) | maks. **38**, p95 **35**, melebihi 128: **0** |
| Panjang token `skenarioA_test.csv` (612 teks) | maks. **38**, p95 **35**, melebihi 128: **0** |

Keputusan: `MODEL_MAX_LENGTH=128`. Karena seluruh teks uji < 128 token, nilai 128
tidak memotong teks apa pun dan metrik di atas tereproduksi persis. Nilai pelatihan
yang sebenarnya tidak dapat dipastikan tanpa skrip Model Engineer; bila nilai itu
≥ 38, perilaku pada dataset ini identik. Bila skrip ditemukan dan memakai nilai < 38,
nilai tersebut harus diikuti.

### 4.3 Verifikasi 3 — kolom input

Header `data/splits/*.csv`:
`complaint_id, complaint_text, complaint_category, priority_level, issue_type, transport_mode, passenger_id`.

- Inferensi hanya memakai `complaint_text`; `issue_type` **tidak** dipakai (tidak tersedia
  saat tiket nyata masuk).
- `transport_mode` diterima API sebagai metadata, tetapi tidak diumpankan ke model.
- Bukti: dengan **hanya** `complaint_text`, Accuracy/F1-Macro kedua model sama persis dengan
  tabel evaluasi. Jika model bergantung pada `issue_type` atau `transport_mode`, hasil ini
  tidak mungkin tereproduksi.
- `reference/text_models.py` hanya mendefinisikan tokenisasi BiLSTM/SVM
  (`[a-z0-9]+(?:-[a-z0-9]+)*`, lowercase), bukan preprocessing IndoBERT. Jalur IndoBERT
  memakai `AutoTokenizer` apa adanya (`do_lower_case=true`).

### 4.4 Verifikasi 4 — fallback mock

| Skenario | Hasil | Bukti |
|---|---|---|
| Folder model tidak ada + `MOCK_MODE=auto` | `build_predictor()` → `MockPredictor`, `is_mock=true` | `tests/test_fallback.py` |
| `MOCK_MODE=always` | Langsung mock tanpa memuat model | `tests/test_fallback.py` |
| `MOCK_MODE=never` + model tidak ada | `FileNotFoundError` (gagal keras) | `tests/test_fallback.py` |
| `GET /health` mode mock | `status=degraded`, `is_mock=true`, `fallback_reason` terisi | `tests/test_api.py` |
| `POST /predict` mode mock | Kontrak lengkap, probabilitas berjumlah 1 | `tests/test_api.py` |

Mock predictor memakai aturan kata kunci sederhana dan **selalu** `is_mock=true`.
Lencana "MODE DEMO" di UI adalah tanggung jawab web (Fase 3/9); service sudah menyediakan
flag yang diperlukan.

### 4.5 Pengujian otomatis dan smoke test

| Perintah | Hasil |
|---|---|
| `pytest -m "not slow" -q` | **18 passed**, 4 deselected |
| `pytest -m slow -q` | **4 passed** (model asli: kontrak, health, batch, endpoint API) |
| `pytest -q` (seluruh suite) | **22 passed** |
| `uvicorn main:app` (port 8011) | `/health` → `status=ok`, `is_mock=false`, device `cpu` |
| `POST /predict` live | label `PELAYANAN_PETUGAS`, confidence 0,7171, prioritas `HIGH` 0,6793, 156,84 ms |

Contoh live di atas sengaja memakai teks "bagasi rusak" yang dikenal rawan salah;
model memprediksi `PELAYANAN_PETUGAS` (bukan `KEAMANAN`), memperkuat kebutuhan
ambang confidence + review manual + hint pola rawan di UI.

### 4.6 Latensi per tiket (50 prediksi)

Diukur dengan `tests/measure_latency.py --n 50`: 50 tiket pertama `skenarioB_test.csv`,
satu tiket per panggilan (batch 1), kategori + prioritas, setelah 3 pemanasan, CPU.

| Metrik | Eksternal (per tiket) | Internal (`latency_ms` prediktor) |
|---|---:|---:|
| Rata-rata | **129,38 ms** | 129,36 ms |
| Median | 128,16 ms | 128,15 ms |
| p95 | 156,71 ms | 156,47 ms |
| Min / maks | 106,24 / 210,43 ms | — |

Catatan:

- Angka ini **tidak** dapat dibandingkan langsung dengan 1,2217/1,2598 dtk pada tabel evaluasi
  karena cara ukur dan batching berbeda; tabel evaluasi tidak menjelaskan metodenya.
- Sesuai aturan read-only, hasil resmi **belum** ditulis ke
  `docs/evaluation/hasil_pengukuran_latensi.md` (folder tersebut tidak boleh diubah).
  Angka dicatat di sini; pemindahan ke path resmi memerlukan izin khusus.
- Berkas kedua model ±950 MB; proses juga memakai memori runtime tambahan (belum diukur
  presisi). RAM minimum 4 GB tetap disarankan.

### 4.7 Kesimpulan verifikasi

✅ Keempat verifikasi wajib **lulus**. Tidak ada ketidakcocokan yang mengharuskan berhenti.
Model asli dipakai secara default (`MOCK_MODE=auto` hanya jatuh ke mock bila model gagal),
`is_mock=false`, dan service siap dihubungkan ke `web/` pada Fase 9.

---

## 5. Implementasi web Fase 7–8 (5 Desember 2026)

Bagian ini mencatat asumsi dan hasil uji bagian web: skema Prisma, seed demo, klien layanan AI,
dan endpoint `POST /api/ai/analyze`. Angka performa model tetap hanya dikutip dari
`docs/evaluation/`; tidak ada angka evaluasi baru di sini.

### 5.1 Asumsi web

#### A-18 — Status, kategori, prioritas, dan peran disimpan sebagai `String`

- **Asumsi**: kolom `status`, `kategoriAi/Final`, `prioritasAi/Final`, `peran`, dan `tipe`
  event disimpan sebagai `String`, bukan enum Prisma.
- **Dasar**: SQLite tidak mendukung enum native; `String` menjaga skema tetap portabel ke
  PostgreSQL/MySQL hanya dengan mengganti `provider`.
- **Dampak**: validasi nilai wajib dilakukan di lapisan aplikasi (Zod). Daftar nilai resmi
  mengikuti `docs/requirements/status_tiket.md`; jangan menambah nilai tanpa memperbarui dokumen.
- **Status**: keputusan implementasi Fase 7.

#### A-19 — Alamat ml-service dan kebijakan timeout/retry

- **Asumsi**: `ML_SERVICE_URL` default `http://localhost:8000`, tetapi `.env` lokal memakai
  `http://127.0.0.1:8000` agar tidak mencoba alamat IPv6 `::1` lebih dulu.
- **Timeout**: `ML_SERVICE_TIMEOUT_MS` default 8000 ms per percobaan.
- **Retry**: `ML_SERVICE_RETRY` default 1, hanya untuk timeout, gangguan jaringan, dan respons 5xx.
  Respons 4xx dan respons yang melanggar kontrak tidak diulang.
- **Dampak**: kegagalan AI dibedakan menjadi `timeout`, `unavailable`, `invalid_response`, dan
  `http_error`, lalu dipetakan ke status HTTP yang sesuai oleh route handler.
- **Status**: keputusan implementasi Fase 8 web.

#### A-20 — `needsReview` dihitung dari confidence kategori dan `is_mock`

- **Asumsi**: `/api/ai/analyze` menambahkan `threshold`, `needsReview`, dan `reviewReason`
  pada respons ml-service. `needsReview=true` bila confidence kategori di bawah ambang
  (default 0,70) atau `is_mock=true`.
- **Dasar**: A-05, A-06, dan A-07 — prioritas tidak memakai ambang otomatis.
- **Dampak**: endpoint hanya **menandai**; ia tidak mengubah label, tidak menulis tiket, dan
  tidak mengisi nilai final. Penulisan `PredictionLog`/`Ticket` dilakukan pada alur pembuatan
  tiket di fase berikutnya.
- **Status**: keputusan implementasi Fase 8 web.

#### A-21 — Endpoint analisis dilindungi autentikasi

- **Asumsi**: `POST /api/ai/analyze` hanya dapat dipanggil oleh pengguna yang sudah login.
- **Dasar**: prompt Fase 7–8 meminta skema database dan integrasi AI terlebih dahulu; A-11
  menetapkan autentikasi sederhana untuk fase UI.
- **Dampak**: route memakai `requireApiUser()` dan mengembalikan 401 tanpa sesi valid.
- **Status**: **Ditutup di Fase 9** (lihat Bagian 6).

### 5.2 Hasil uji

| Pemeriksaan | Hasil |
|---|---|
| `npx prisma migrate dev --name init` | Migrasi `20261205112123_init` dibuat dan diterapkan |
| `npx prisma db seed` | Idempoten; 2 user, 50 tiket, 145 `TicketEvent`, 50 `PredictionLog`, 6 `Correction`, 3 `Setting` |
| Sebaran status seed | `BARU` 16, `DIPROSES` 13, `SELESAI` 16, `DITOLAK` 5 |
| Tiket "Perlu Review" seed | 11 (`status=BARU AND isReviewed=false`) |
| Simulasi AI gagal seed | 3 `PredictionLog` dengan `errorCode=AI_UNAVAILABLE` |
| `npx tsc --noEmit` | Lulus tanpa error |
| `npm run build` | Lulus; route `/` statis dan `/api/ai/analyze` dinamis |
| `GET http://127.0.0.1:8000/health` | `status=ok`, `is_mock=false`, `device=cpu`, versi `indobert_B_kategori+indobert_A_prioritas` |
| `POST /api/ai/analyze` (ml-service hidup) | 200; teks "Bus terlambat lebih dari satu jam tanpa penjelasan." → `KETEPATAN_WAKTU` 0,9944, prioritas `MEDIUM` 0,4308, latensi 137,48 ms, `needsReview=false` |
| `POST /api/ai/analyze` teks < 10 karakter | 400 `VALIDATION_ERROR` dengan pesan field `text` |
| `POST /api/ai/analyze` body bukan JSON | 400 `INVALID_JSON` |
| `POST /api/ai/analyze` saat ml-service tidak dapat dihubungi | 503 `AI_UNAVAILABLE` |

Catatan hasil live: prioritas `MEDIUM` dengan confidence 0,4308 tetap ditampilkan sebagai
**saran AI**, bukan keputusan final. Ini konsisten dengan A-07 dan bukan klaim akurasi baru.
Latensi 137,48 ms hanya satu sampel smoke test; angka latensi resmi 50 prediksi ada di Bagian 4.6.

---

## 6. Catatan implementasi Fase 9 (integrasi prediksi ke tiket)

Tanggal: 6 Desember 2026.

### A-22 — Ambang confidence dibaca dari `Setting`, lalu env, lalu default

- **Asumsi**: urutan prioritas nilai ambang adalah `Setting.confidenceThreshold` (jika valid
  0–1), lalu `CONFIDENCE_THRESHOLD`, lalu 0,70.
- **Dasar**: prompt Fase 9 meminta aturan bisnis konfigurabel lewat `Setting`/`.env`.
- **Dampak**: `getActiveConfidenceThreshold()` berada di `web/src/lib/settings.ts` (server-only,
  mengakses Prisma). `web/src/lib/rules.ts` tetap bebas dependensi agar aman diimpor komponen
  client yang hanya memakai `formatConfidence()`.
- **Status**: keputusan implementasi Fase 9.

### A-23 — `Correction` hanya untuk nilai final yang berbeda dari prediksi AI

- **Asumsi**: persetujuan admin atas hasil AI (nilai final = nilai AI) **tidak** ditulis ke
  `Correction`; hanya perubahan nilai yang berbeda dari prediksi AI yang dicatat.
- **Dasar**: laporan Fase 6 memakai jumlah `Correction` sebagai proxy kualitas model. Mencatat
  persetujuan sebagai koreksi akan menggelembungkan angka tersebut.
- **Dampak**: perubahan final tetap tercatat di `TicketEvent` (`REVIEW`/`KOREKSI`) untuk audit;
  `Correction` khusus menjadi data pelatihan ulang. Untuk tiket tanpa prediksi AI
  (`nilaiAi=null`), penetapan final manual tidak dihitung sebagai koreksi AI.
- **Status**: keputusan implementasi Fase 9.

### A-24 — Kegagalan AI dicatat sebagai `PredictionLog`, tiket tetap tersimpan

- **Asumsi**: bila ml-service gagal/timeout, tiket dibuat tanpa `kategoriAi`/`prioritasAi`
  dan tetap berstatus `BARU` + `isReviewed=false` (antrean manual). Percobaan prediksi dicatat
  di `PredictionLog` dengan `errorCode` (`timeout`, `unavailable`, `invalid_response`,
  `http_error`, atau `PREDICTION_FAILED`) dan `errorMessage`.
- **Dasar**: prompt Fase 9 butir fallback; skema Fase 7 sudah menyediakan kolom error.
- **Dampak**: kegagalan tidak menahan pembuatan tiket dan tetap terlihat di laporan kualitas.
- **Status**: teruji dengan ml-service dimatikan lalu dinyalakan kembali.

### A-25 — Analisis ulang hanya sebelum review dan bukan tiket final

- **Asumsi**: tombol "Analisis ulang dengan AI" hanya tersedia untuk tiket berstatus
  `BARU`/`DIPROSES` dan `isReviewed=false`. Setelah admin menyimpan nilai final, hasil AI
  tidak ditimpa lagi.
- **Dasar**: menjaga jejak audit antara nilai AI asli dan nilai final yang sudah disetujui.
- **Dampak**: endpoint `POST /api/tickets/[id]/reanalyze` mengembalikan 409 untuk tiket yang
  sudah direview/final, 503 bila AI tidak tersedia, dan mencatat `TicketEvent` tipe
  `ANALISIS_ULANG` saat berhasil. Prediksi baru tetap masuk `PredictionLog`.
- **Status**: keputusan implementasi Fase 9.

### A-26 — Pengguna lama berperan `petugas` dipromosikan menjadi `admin`

- **Asumsi**: seluruh baris `User` dengan `peran='petugas'` diubah menjadi `admin`, bukan dihapus.
- **Dasar**: menjaga relasi audit (`createdBy`, `updatedBy`, `TicketEvent.actorId`,
  `Correction.actorId`) dan tidak menghilangkan riwayat penanganan.
- **Dampak**: migrasi SQLite menulis ulang tabel `User` dengan `CASE WHEN peran='petugas' THEN
  'admin'`; kode aplikasi hanya mengenal `admin`.
- **Status**: diterapkan pada migrasi `20261207150021_peran_warga_publik`.

### A-27 — `trackingToken` hanya untuk tiket `WARGA`

- **Asumsi**: `trackingToken` nullable dan unik; dibuat 24 byte acak base64url (±192 bit) hanya
  saat `sumber='WARGA'`. Tiket `ADMIN` tidak memiliki token.
- **Dasar**: mencegah tiket lama/admin diakses lewat portal publik dan menghindari token yang tidak
  pernah dipakai.
- **Dampak**: `/api/public/status` selalu memfilter `sumber='WARGA'` dan `trackingToken != null`;
  tabrakan token ditangani dengan retry pembuatan tiket.
- **Status**: keputusan implementasi.

### A-28 — Catatan publik diambil dari event `STATUS` terakhir

- **Asumsi**: "catatan publik" adalah `TicketEvent.catatan` pada event bertipe `STATUS` terakhir;
  event `CATATAN` internal tidak pernah diekspos.
- **Dasar**: catatan status ditulis admin untuk konteks penanganan dan aman ditampilkan; catatan
  internal dapat memuat informasi operasional.
- **Dampak**: bila belum ada catatan status, dipakai pesan umum per status; panjang catatan
  dibatasi 500 karakter.
- **Status**: keputusan implementasi.

### A-29 — Rate limit publik disimpan di memori

- **Asumsi**: kiriman keluhan dibatasi 5 per 10 menit per IP dan cek status 20 per 10 menit per IP,
  disimpan di `Map` proses Node.js.
- **Dasar**: demo satu instance; menghindari dependensi Redis.
- **Dampak**: batas tidak dibagi antar-instance dan hilang saat server restart. Keterbatasan ini
  dicatat di README. Untuk produksi, gunakan penyimpanan bersama.
- **Status**: keputusan implementasi; batas dapat diubah di route publik.

### A-30 — Honeypot dan pesan error generik

- **Asumsi**: field `website` adalah honeypot; bila terisi, endpoint mengembalikan 400 generik.
  Kode/token yang salah atau tidak ada sama-sama menghasilkan 404 generik.
- **Dasar**: mengurangi spam bot dan mencegah enumerasi tiket.
- **Dampak**: tidak ada perbedaan pesan antara "kode tidak ditemukan" dan "token salah".
- **Status**: keputusan implementasi.

### A-31 — Token tidak dimasukkan ke URL

- **Asumsi**: tautan dari halaman sukses hanya membawa `kode`; token harus diketik ulang di
  `/cek-status`.
- **Dasar**: token di URL dapat bocor lewat riwayat browser, log server, atau header Referer.
- **Dampak**: warga perlu menyalin token; tombol "Salin token" disediakan.
- **Status**: keputusan implementasi.

### A-32 — Prompt master dan label kategori tetap historis

- **Asumsi**: `docs/PROMPT_SYSTEM_ENGINEER_TAHAP5.md` dibiarkan sebagai prompt historis dan tidak
  ditulis ulang; label kategori `PELAYANAN_PETUGAS` serta kata kunci `petugas` pada mock predictor
  tidak berubah karena merujuk pada kategori keluhan, bukan peran pengguna.
- **Dasar**: label adalah bagian dari model dan dataset evaluasi (read-only).
- **Dampak**: dokumen dan UI peran memakai istilah Admin/Warga, sedangkan label kategori tetap.
- **Status**: dicatat; penyimpangan dari prompt lama dijelaskan di dokumen ini.

### 6.1 Hasil uji tiga skenario

| Skenario | Hasil |
|---|---|
| Tiket normal (ml-service hidup) | 201; kategori `KETEPATAN_WAKTU` confidence 0,9392; `needsReview=false`; `PredictionLog` sukses tercatat; koreksi prioritas `MEDIUM` -> `HIGH` tercatat di `Correction` |
| Tiket confidence rendah | 201; teks "Bagasi saya rusak..." -> `KETEPATAN_WAKTU` confidence 0,4834; `needsReview=true` dengan alasan "di bawah ambang 0,70"; koreksi kategori `KETEPATAN_WAKTU` -> `KEAMANAN` tercatat di `Correction` |
| Tiket saat ml-service mati | 201; `ai=null`, kategori/prioritas kosong, `isReviewed=false`; `PredictionLog` gagal `errorCode=unavailable`; setelah service dinyalakan, analisis ulang 200 -> `FASILITAS` 0,9919, `PredictionLog` sukses + event `ANALISIS_ULANG` |
| `npx tsc --noEmit` | Lulus tanpa error |
| `npm run build` | Lulus; route `/api/tickets/[id]/reanalyze` terdaftar dinamis |

## 7. Restyle UI ke desain Stitch laporIN! (20 Desember 2026)

### A-33 — Identitas visual laporIN!

- **Asumsi**: nama tampilan aplikasi menjadi **laporIN!** dengan token warna, tipografi
  (Red Hat Display, Instrument Sans, Spline Sans Mono), radius, dan gerak dari
  `docs/design/stitch_laporin_citizen_portal_ui/.../laporin_design_system.md`.
- **Dasar**: desain Stitch yang disediakan tim. Nama token Tailwind lama dipertahankan agar
  semua komponen ikut berubah tanpa disentuh satu per satu.
- **Dampak**: font dimuat lewat `next/font/google` (diunduh saat build, di-host sendiri);
  ikon Material Symbols diganti `components/ui/Icon.tsx` (SVG inline, tanpa CDN).
- **Status**: keputusan implementasi.

### A-34 — Penyesuaian desain portal warga Stitch

- **Asumsi**: beranda mengikuti tata letak Stitch (hero + kartu lacak tiket + form lapor inline,
  peta rute beranimasi, feed laporan terbaru), dengan penyesuaian berikut:
  - **Feed "Laporan warga terbaru" dibuat anonim**: hanya kategori final, prioritas final, moda,
    status, dan waktu. Tanpa kode tiket, teks keluhan, nama, kontak, atau hasil AI (US-W2, US-W3).
    Feed memuat 9 tiket terbaru **apa pun statusnya**, termasuk yang belum ditinjau admin
    (ditandai "Belum diklasifikasi"; kategori AI tidak ditampilkan). Feed diperbarui langsung
    setelah warga mengirim laporan (`router.refresh()`) dan otomatis tiap 15 detik selama tab
    terlihat; laporan berumur < 15 menit diberi penanda "Baru masuk".
  - **Peta rute adalah ilustrasi** (dilabeli "Simulasi" dan "bukan posisi armada sebenarnya");
    nama halte dibuat generik. Kartu rute menampilkan jumlah tiket aktif (BARU/DIPROSES) asli
    per moda BUS, KERETA, ANGKOT.
  - **Kartu lacak** meminta kode + token dan memanggil `/api/public/status` (aturan A-30/A-31).
  - **Form lapor**: chip topik hanya mengganti contoh teks dan tidak dikirim (kategori tetap dari
    AI lalu admin); "Tingkat urgensi" tidak dipakai karena prioritas bukan wewenang warga;
    kolom lokasi opsional digabung ke teks keluhan sebagai `Lokasi: ...`.
- **Gerak**: tanpa GSAP/Lenis/Motion (CDN). Kendaraan bergerak dengan SVG `animateMotion`,
  aliran jalur dengan keyframe `dash-flow`, kartu muncul via IntersectionObserver. Semua
  dimatikan bila `prefers-reduced-motion`.
- **Status**: keputusan implementasi.

## 8. Deploy gratis: Render + Neon + Vercel (21 Desember 2026)

### A-35 — ml-service di Render free memakai ONNX int8, bukan torch

- **Asumsi**: hosting ml-service harus gratis tanpa kartu/deposit. Hugging Face Spaces
  (Docker/Gradio) kini butuh paket berbayar, Google Cloud Run butuh akun billing, sehingga
  dipilih **Render free** (RAM 512 MB, CPU 0,1). Torch + dua model IndoBERT fp32 (±475 MB
  per model) tidak muat, maka kedua model produksi diekspor ke **ONNX dengan kuantisasi
  dinamis int8** (`scripts/export_onnx.py`, ±119,5 MB per model) dan dijalankan dengan
  ONNX Runtime tanpa torch/transformers (`ml-service/onnx_predictor.py`, `MODEL_BACKEND=onnx`).
- **Preprocessing**: tetap `tokenizer.json` yang sama, truncation 128 token. Verifikasi
  `scripts/verify_onnx.py` menunjukkan **0 selisih token** pada seluruh data uji.
- **Dampak ke performa** (diukur pada split uji yang sama dengan tabel evaluasi; angka torch
  identik dengan `tabel_perbandingan_model.csv`):

  | Tugas (split uji) | n | Torch fp32 Acc / F1-Macro | ONNX int8 Acc / F1-Macro | Label sama |
  |---|---|---|---|---|
  | Kategori (Skenario B) | 589 | 0,7725 / 0,7778 | 0,7725 / 0,7780 | 99,83% |
  | Prioritas (Skenario A) | 612 | 0,4673 / 0,4828 | 0,4673 / 0,4827 | 99,35% |

  Selisih probabilitas maksimum per kelas: 0,125 (kategori), 0,0156 (prioritas), sehingga
  confidence pada kasus dekat ambang bisa sedikit berbeda dari model fp32. Angka resmi laporan
  tetap dari `tabel_perbandingan_model.csv`; tabel di atas hanya bukti kesetaraan versi deploy.
- **Memori**: proses uvicorn + dua sesi ONNX (tanpa torch) ±363 MB setelah dimuat, puncak
  ±390 MB (diukur lokal di Windows). Ini di bawah 512 MB, tetapi margin tidak besar.
- **Distribusi model**: `models_onnx/` tidak di-commit (aturan file besar). File diunggah ke
  repo **model** privat Hugging Face Hub (gratis; yang berbayar hanya Spaces) dan diunduh
  `ml-service/download_models.py` saat build Render.
- **Versi model** yang tersimpan di tiket: `indobert_B_kategori+indobert_A_prioritas (onnx-int8)`,
  agar hasil versi deploy bisa dibedakan dari versi lokal torch.
- **Status**: keputusan implementasi.

### A-36 — Kunci API ml-service

- **Asumsi**: URL Render bersifat publik, maka `POST /predict` mewajibkan header `X-API-Key`
  bila env `ML_API_KEY` diisi (perbandingan waktu-konstan). `/health` tetap terbuka untuk
  health check Render. Bila `ML_API_KEY` kosong (dev lokal/pengujian), endpoint terbuka seperti
  sebelumnya. Web mengirim header dari `ML_SERVICE_API_KEY`.
- **Status**: keputusan implementasi.

### A-37 — Database pindah dari SQLite ke PostgreSQL (Neon)

- **Asumsi**: Vercel tidak menyimpan file SQLite secara permanen, maka database memakai
  **Neon Postgres** (paket gratis). Migrasi SQLite lama diganti satu migrasi
  `init_postgres` yang dibuat dari skema (`prisma migrate diff`); data demo dibuat ulang
  lewat seed. Pencarian tiket memakai `mode: "insensitive"` agar perilakunya sama dengan
  SQLite (tidak peka huruf besar-kecil).
- **Dampak**: dev lokal kini butuh Postgres (mis. branch `dev` di Neon).
- **Status**: keputusan implementasi.

### A-38 — Salinan CSV evaluasi di `web/src/data/`

- **Asumsi**: Root Directory Vercel = `web`, sehingga `docs/` tidak ikut ter-deploy. Salinan
  identik `tabel_perbandingan_model.csv` disimpan di `web/src/data/` dan disertakan lewat
  `outputFileTracingIncludes`. Sumber resmi tetap di `docs/evaluation/tables/` (read-only);
  salinan harus diperbarui bila tabel evaluasi berubah.
- **Status**: keputusan implementasi.
