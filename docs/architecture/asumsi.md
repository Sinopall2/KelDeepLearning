# Asumsi dan Hasil Verifikasi Awal

Semua asumsi yang diambil karena informasi tidak tersedia dicatat di sini.
Asumsi bertanda **Perlu verifikasi** wajib diuji ulang di Fase 8 (integrasi model).
Jangan mengubah isi `docs/evaluation/`, `data/splits/`, atau `ml-service/models/`.

Tanggal pencatatan: 5 Desember 2026 (Fase 1).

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
- **Status**: terverifikasi dari artefak. Kesesuaian skor menunggu Fase 8.

### A-02 — Panjang token maksimum inferensi = 128

- **Asumsi**: gunakan `max_length = 128` token.
- **Dasar**: `tokenizer_config.json` berisi `model_max_length` = 1e36 (nilai sentinel, tidak berguna).
  `max_position_embeddings` = 512. Teks keluhan pada `data/splits/` pendek:
  panjang karakter maksimum 256 (train) dan 245 (test B), persentil ke-95 ≈ 216–219 karakter.
  Dengan tokenizer IndoBERT, 128 token memberi ruang lebih dari cukup.
- **Dampak**: nilai disimpan di `MODEL_MAX_LENGTH`; harus sama untuk kategori dan prioritas.
- **Status**: **Perlu verifikasi** — cocokkan dengan skrip pelatihan Model Engineer (tidak ada di repo ini).
  Bila skrip pelatihan ditemukan dan memakai nilai lain, ikuti nilai pelatihan.

### A-03 — Input model hanya `complaint_text`

- **Asumsi**: kedua model menerima teks keluhan saja; `transport_mode` tidak diumpankan ke model
  (hanya disimpan sebagai metadata tiket dan filter).
- **Dasar**: `issue_type` tidak tersedia saat tiket nyata masuk, sehingga model produksi tidak boleh
  bergantung padanya. Tidak ada skrip pelatihan di repo untuk memastikan apakah `transport_mode`
  ikut digabung. Header `data/splits/*.csv` memuat `complaint_text`, `transport_mode`, dan `issue_type`.
- **Dampak**: `POST /predict` menerima `transport_mode` opsional untuk dicatat, tetapi predictor
  hanya memakai `text` sampai terbukti sebaliknya.
- **Status**: **Perlu verifikasi** di Fase 8 dengan uji regresi 20+20 contoh dari
  `docs/evaluation/errors/errors_B_kategori_IndoBERT.csv` dan contoh benar.

### A-04 — Preprocessing IndoBERT memakai tokenizer Hugging Face apa adanya

- **Asumsi**: teks IndoBERT tidak melalui regex `tokenize()` milik BiLSTM; gunakan
  `AutoTokenizer.from_pretrained(dir)` (`do_lower_case=true`), `truncation=True`, `max_length` sesuai A-02.
- **Dasar**: `ml-service/reference/text_models.py` adalah sumber kebenaran untuk BiLSTM/SVM
  (regex `[a-z0-9]+(?:-[a-z0-9]+)*`, lowercase). IndoBERT memiliki tokenizer sendiri;
  menerapkan regex BiLSTM sebelum tokenizer BERT justru berisiko mengubah distribusi teks.
- **Dampak**: fungsi preprocessing di `ml-service` dipisah: jalur BERT vs jalur BiLSTM.
  Jangan "menulis ulang" normalisasi tanpa bukti.
- **Status**: **Perlu verifikasi** bila skrip pelatihan IndoBERT ditemukan.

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

- **Asumsi**: label prioritas AI tidak pernah menjadi `prioritasFinal` tanpa persetujuan petugas.
- **Dasar**: F1-Macro prioritas hanya 0.4673–0.4936 pada semua model; kelas LOW/MEDIUM sering tertukar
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

- **Asumsi**: Auth.js Credentials + hash password; dua peran (`admin`, `petugas`); akun demo fiktif
  (`admin@demo.local`, `petugas@demo.local`) dengan password yang hanya untuk demo.
- **Dasar**: prompt mengizinkan Auth.js atau JWT sederhana.
- **Dampak**: tidak ada registrasi publik; admin membuat akun petugas (dapat ditunda bila waktu terbatas).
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

### A-15 — Verifikasi kecocokan model ditunda ke Fase 8

- **Asumsi**: model di folder produksi adalah model yang menghasilkan angka Tahap 4.
- **Dasar**: belum ada `predictor.py`; verifikasi penuh membutuhkan pemuatan model dan inferensi.
- **Target verifikasi**:
  - Kategori B IndoBERT: Accuracy **0.7725**, F1-Macro **0.7778** pada `skenarioB_test.csv`.
  - Prioritas A IndoBERT: Accuracy **0.4673**, F1-Macro **0.4828** pada `skenarioA_test.csv`.
- **Dampak**: bila tidak cocok, **jangan lanjut**; laporkan ke Model Engineer.
- **Status**: **Perlu verifikasi** (wajib Fase 8).

### A-16 — Git belum diinisialisasi

- **Asumsi**: repositori proyek belum memiliki `.git`; commit Fase 1–2 dilakukan setelah
  `.gitignore` dibuat (mengecualikan `ml-service/models/`, `data/`, `.venv/`, `node_modules/`, `.env`).
- **Dasar**: `git status` mengembalikan "not a git repository".
- **Dampak**: commit dibuat lokal, tanpa remote.
- **Status**: tindakan Fase 1–2.

### A-17 — Nilai final sementara diisi dari AI saat tiket dibuat

- **Asumsi**: `kategoriFinal` dan `prioritasFinal` diisi nilai AI saat pembuatan tiket, tetapi
  `isReviewed=false` dan UI memberi label "Sementara · Saran AI" sampai petugas menyetujui/mengoreksi.
- **Dasar**: dashboard/laporan membutuhkan nilai untuk agregasi sejak tiket masuk; memisahkan
  `kategoriAi`/`prioritasAi` (tidak berubah) dari field final (dapat berubah) tetap menjaga audit.
- **Dampak**: laporan wajib menampilkan cakupan review; nilai sementara tidak boleh disebut
  "keputusan final". Bila AI gagal, field final tetap `null`.
- **Status**: keputusan desain; dapat ditinjau di Fase 7.

---

## 3. Asumsi yang masih terbuka (ringkas)

| ID | Asumsi | Diverifikasi kapan |
|---|---|---|
| A-02 | `max_length = 128` | Fase 8 (cocokkan skrip pelatihan) |
| A-03 | Input hanya `complaint_text` | Fase 8 (uji regresi) |
| A-04 | Preprocessing = tokenizer HF apa adanya | Fase 8 |
| A-10 | XLSX = CSV | Bila diperlukan |
| A-15 | Artefak model = angka Tahap 4 | Fase 8 (wajib) |
