# PROMPT MASTER — Tahap 5: System Engineer
## Website AI Customer Service & Ticket Management (klasifikasi kategori & prioritas keluhan transportasi)

> Cara pakai: taruh semua berkas evaluasi (Tahap 4) di folder `docs/evaluation/` sesuai struktur di bawah, buka folder proyek di Claude Code (atau agen coding lain), lalu tempel isi dari bagian "PROMPT" sampai sebelum "STRUKTUR FOLDER".

---

## PROMPT

Kamu adalah **System Engineer** pada proyek "AI Customer Service & Ticket Management". Tugasmu membangun website manajemen tiket keluhan transportasi (berbahasa Indonesia) yang memakai model NLP hasil tahap sebelumnya. Kerjakan seluruh 10 pekerjaan di bawah secara berurutan, dalam satu repositori, dan berhenti di setiap *checkpoint* untuk melaporkan ringkasan singkat.

### 0. Konteks yang wajib dibaca dulu
Sebelum menulis kode apa pun, baca semua berkas di `docs/evaluation/` (ringkasan: `summary/kesimpulan_evaluasi.md`, tabel: `tables/`, audit split: `audit/`, confusion matrix & grafik: `figures/`, daftar salah prediksi: `errors/`). Jangan mengarang angka; semua angka di website/laporan harus bersumber dari berkas tersebut.

**Tugas klasifikasi**
- Kategori (6 kelas): FASILITAS, INFORMASI_LAYANAN, KEAMANAN, KENYAMANAN, KETEPATAN_WAKTU, PELAYANAN_PETUGAS
- Prioritas (3 kelas): HIGH, MEDIUM, LOW
- Input: teks keluhan bahasa Indonesia (+ opsional `transport_mode`, mis. PESAWAT, ANGKOT)

**Hasil evaluasi (F1-Macro, data uji identik untuk ketiga model)**

| Eksperimen | TF-IDF+SVM | BiLSTM | IndoBERT |
|---|---|---|---|
| A – Kategori | 1.0000 | 1.0000 | 1.0000 |
| A – Prioritas | 0.4870 | 0.4936 | 0.4828 |
| B – Kategori | 0.6071 | 0.4497 | **0.7778** |

Ukuran model: SVM 0.02–0.24 MB, BiLSTM 0.47–1.03 MB, IndoBERT ±475 MB (satu model per tugas → kategori + prioritas ±950 MB). Waktu inferensi IndoBERT 1.2–2.4 dtk pada pengukuran evaluasi (satuan/cara ukur belum jelas — ukur ulang per satu tiket di Fase 8).

**Temuan yang HARUS memengaruhi desain (jangan diabaikan)**
1. **Skenario A – Kategori skor 1.0 di semua model** → data sintetis berbasis template, tidak menunjukkan kemampuan generalisasi. Skenario B (split berbeda; 261 `passenger_id` beririsan, 0 overlap teks/complaint_id) adalah gambaran yang lebih realistis → IndoBERT dipilih sebagai model utama untuk **kategori**.
2. **Prioritas tidak andal**: semua model hanya F1-Macro ≈ 0.48–0.49 (IndoBERT justru terendah, selisih kecil). Kelas LOW dan MEDIUM sering tertukar. Maka prioritas di UI harus diperlakukan sebagai **saran AI yang bisa diubah petugas**, bukan keputusan otomatis.
3. **Kesalahan kategori IndoBERT (Skenario B) terpola, bukan acak** (134 dari 589 salah), terkonsentrasi pada tiga jenis keluhan:
   - "bagasi rusak" (label KEAMANAN) → sering diprediksi KETEPATAN_WAKTU (39 kasus)
   - "proses boarding lambat" (label KETEPATAN_WAKTU) → diprediksi KEAMANAN (45 kasus)
   - "penolakan penumpang" (label PELAYANAN_PETUGAS) → INFORMASI_LAYANAN (28) / KEAMANAN (17)
   Artinya perlu **ambang confidence + jalur review manual**, dan fitur koreksi kategori oleh petugas yang disimpan sebagai data untuk pelatihan ulang.
4. **Ukuran IndoBERT besar** → muat model sekali saat service AI start (singleton), jangan per-request; dokumentasikan kebutuhan RAM/GPU dan sediakan *fallback* (mode "model tidak tersedia" → tiket tetap bisa dibuat dan diklasifikasi manual).

### 1. Keputusan teknis (catat di `docs/architecture/keputusan_teknis.md`)
Arsitektur: **dua proses tanpa Docker**. Hampir seluruh sistem ditulis dengan JavaScript/TypeScript; Python hanya dipakai untuk menjalankan model IndoBERT (karena model hasil fine-tuning berformat PyTorch/Hugging Face).

- **Aplikasi web (utama):** **Next.js (App Router) + TypeScript + Tailwind CSS**. Frontend dan backend (Route Handlers `/api/*`) berada dalam satu proyek `web/`.
- **ORM & Database:** **Prisma**. Default **SQLite** (`DATABASE_URL="file:./dev.db"`) agar tidak perlu instal database; struktur skema harus kompatibel agar bisa pindah ke PostgreSQL/MySQL hanya dengan mengganti `provider` dan `DATABASE_URL`. (Jika user menyebut database lain di berkas konfigurasi, ikuti itu.)
- **Grafik:** Recharts. **Validasi:** Zod. **Auth:** Auth.js (credentials) atau JWT sederhana, peran `admin` dan `petugas`.
- **Service AI (kecil):** folder `ml-service/` berisi **FastAPI** (± satu berkas utama) + `transformers` + `torch`. Hanya menyediakan `POST /predict` dan `GET /health`. Tidak mengakses database. Next.js memanggilnya lewat `ML_SERVICE_URL` (default `http://localhost:8000`).
- **Cara menjalankan (tanpa Docker):** terminal 1 → `cd ml-service && uvicorn main:app --port 8000`; terminal 2 → `cd web && npm run dev`. Sediakan juga skrip root `npm run dev:all` (mis. dengan `concurrently`) dan dokumentasikan di README.
- Path model dibaca dari `ml-service/.env` (`MODEL_KATEGORI_DIR`, `MODEL_PRIORITAS_DIR`).

**Model yang tersedia dari Model Engineer (Orang 3 & 2) — sudah ada, jangan memakai mock kecuali folder model kosong**

Sumber asli (`tubes/output/`) sudah ditaruh di repo seperti ini:
- `ml-service/models/indobert_B_kategori/` → **model kategori untuk produksi** (dilatih di split B, yang lebih realistis; F1-Macro 0.7778)
- `ml-service/models/indobert_A_prioritas/` → **model prioritas untuk produksi** (satu-satunya model prioritas; F1-Macro 0.4828, hanya "saran")
- `ml-service/models/indobert_A_kategori/` → hanya untuk pembanding/uji regresi, **bukan** untuk produksi (data sintetis, skor 1.0 tidak mencerminkan dunia nyata)
- `ml-service/models/baseline/` → `bilstm_*.pt` dan `svm_*.joblib` (opsional; hanya dipakai bila ingin fitur pembanding model, tidak wajib)
- `ml-service/reference/text_models.py` → **sumber kebenaran untuk preprocessing teks dan definisi kelas model (mis. BiLSTM)**. Baca dulu; fungsi preprocessing di inferensi harus identik dengan yang dipakai saat pelatihan, jangan menulis ulang sendiri.
- `data/splits/` → `skenarioA_{train,val,test}.csv`, `skenarioB_{train,val,test}.csv` (read-only; dipakai untuk seed data demo, regresi model, dan bahan contoh di halaman Analisis)
- `docs/data/` → `fig_cleaning_report.png`, `fig_profil_dataset.png` (dipakai sebagai referensi/lampiran laporan)

Setiap folder IndoBERT berisi `config.json`, `model.safetensors` (±474 MB), `tokenizer.json`, `tokenizer_config.json`. Muat dengan `AutoTokenizer.from_pretrained(dir)` dan `AutoModelForSequenceClassification.from_pretrained(dir)`.

**Wajib diverifikasi sebelum menulis `predictor.py` (tulis hasilnya di `docs/architecture/asumsi.md`):**
1. Buka `config.json` tiap model: ambil `id2label`/`label2id` dan `num_labels`. Jika labelnya generik (`LABEL_0`, dst.), petakan dengan urutan alfabet (sesuai urutan di confusion matrix: kategori = FASILITAS, INFORMASI_LAYANAN, KEAMANAN, KENYAMANAN, KETEPATAN_WAKTU, PELAYANAN_PETUGAS; prioritas = HIGH, LOW, MEDIUM) dan **verifikasi** dengan menjalankan model pada `skenarioB_test.csv` / `skenarioA_test.csv` lalu cocokkan akurasi/F1 dengan `tabel_perbandingan_model.csv` (B kategori IndoBERT: Acc 0.7725, F1 0.7778; A prioritas IndoBERT: Acc 0.4673, F1 0.4828). Jika tidak cocok, jangan lanjut—laporkan.
2. Panjang token maksimum: cek `tokenizer_config.json` (`model_max_length`) dan `text_models.py`/skrip pelatihan; gunakan nilai yang sama dengan saat pelatihan.
3. Kolom input yang dipakai saat pelatihan (hanya `complaint_text`, atau digabung `transport_mode`/`issue_type`): baca header `data/splits/*.csv` dan `text_models.py`. Karena `issue_type` tidak tersedia saat tiket nyata masuk, pastikan model **tidak** bergantung pada `issue_type`.
4. Jika folder model kosong atau gagal dimuat → fallback ke **mock predictor** (aturan kata kunci sederhana) dengan `is_mock=true` dan lencana "MODE DEMO" di UI.

**Catatan penting untuk repo:** `model.safetensors` ±474 MB per model melebihi batas 100 MB GitHub. Tambahkan `ml-service/models/` dan `data/` ke `.gitignore` (atau gunakan Git LFS), dan tulis di README cara tim mengambil model (mis. via Google Drive). Total model produksi (kategori B + prioritas A) ±950 MB; RAM minimal disarankan 4 GB.

### 2. Alur kerja (10 pekerjaan → 10 fase)

**Fase 1 — Merancang kebutuhan dan alur website**
Hasilkan di `docs/requirements/`: `kebutuhan_fungsional_nonfungsional.md`, `user_stories.md`, `alur_pengguna.md` (diagram Mermaid: buat tiket → AI klasifikasi → review petugas → penanganan → selesai), `status_tiket.md` (BARU → DIPROSES → SELESAI / DITOLAK), `peran_dan_hak_akses.md`. Kebutuhan nonfungsional harus memuat temuan evaluasi di atas (ambang confidence, override petugas, fallback model).
✅ Checkpoint 1: ringkas kebutuhan utama dan 3 asumsi yang kamu ambil.

**Fase 2 — Desain antarmuka**
Buat `docs/design/`: wireframe tiap halaman (Mermaid/ASCII/HTML statis), design tokens yang diterjemahkan ke `tailwind.config` (warna, tipografi), komponen UI utama, dan pola tampilan hasil AI: badge kategori, badge prioritas dengan label "Saran AI", bar confidence, dan peringatan "Perlu review" bila confidence rendah. Bahasa UI: Indonesia. Responsif (desktop & mobile), aksesibel (kontras, label form).
✅ Checkpoint 2.

**Fase 3 — Halaman Dashboard** (`/dashboard`)
Kartu ringkasan (total tiket, tiket baru, perlu review, rata-rata waktu penyelesaian), grafik distribusi kategori, prioritas, tren tiket per hari, daftar tiket prioritas HIGH terbaru. Data dari `/api/dashboard/*`, bukan hard-code.

**Fase 4 — Halaman Manajemen Tiket** (`/tickets`, `/tickets/[id]`)
Daftar tiket dengan pencarian, filter (kategori, prioritas, status, moda transportasi, tanggal), pagination, urutan. Halaman detail: teks keluhan, hasil AI (kategori, prioritas, confidence, versi model), form koreksi kategori/prioritas oleh petugas (simpan nilai asli AI dan nilai final), ubah status, catatan penanganan, riwayat perubahan (audit log). Form buat tiket baru.

**Fase 5 — Halaman Analisis Pesan AI** (`/analisis`)
Kotak input teks keluhan → tombol Analisis → tampilkan kategori, prioritas, confidence tiap kelas (bar), dan model yang dipakai. Tombol "Buat tiket dari analisis ini". Beri catatan keterbatasan model (prioritas = saran). Sertakan contoh keluhan siap pakai.

**Fase 6 — Halaman Laporan** (`/laporan`)
Laporan periodik (rentang tanggal): volume per kategori/prioritas/moda, waktu penyelesaian, jumlah koreksi petugas atas prediksi AI (proxy kualitas model di produksi), ekspor CSV dan cetak/PDF. Tambah panel statis "Evaluasi Model" yang membaca `docs/evaluation/tables/tabel_perbandingan_model.csv` (tabel + grafik perbandingan ketiga model, tampilkan juga catatan sintetis Skenario A vs B).

**Fase 7 — Database tiket**
Tulis `web/prisma/schema.prisma` dengan model minimal: `User`, `Ticket` (id, kode tiket, teks, moda, status, kategoriAi, prioritasAi, confidenceKategori, confidencePrioritas, kategoriFinal, prioritasFinal, modelVersion, isReviewed, timestamps), `TicketEvent` (audit log), `PredictionLog` (input, output, latensi, modelVersion, isMock), `Correction` (untuk pelatihan ulang), `Setting` (ambang confidence). Buat migrasi Prisma, seed data demo (±50 tiket Indonesia realistis, fiktif) di `prisma/seed.ts`, indeks untuk kolom filter. Dokumentasikan ERD (Mermaid) di `docs/architecture/erd.md`.

**Fase 8 — Integrasi IndoBERT**
Di `ml-service/`: muat tokenizer + model kategori dan prioritas **sekali** saat startup; `POST /predict` menerima `{text, transport_mode?}` dan mengembalikan `{kategori:{label,confidence,probabilities}, prioritas:{...}, model_version, is_mock, latency_ms}`; `torch.no_grad()`, CPU/GPU otomatis; batas panjang token sesuai konfigurasi pelatihan (baca dari config model; jika tidak ada, catat asumsi). `GET /health` mengembalikan status model, versi, device.
Di `web/`: buat `lib/mlClient.ts` (timeout, retry 1x, penanganan error) dan route `POST /api/ai/analyze` yang memanggil service tersebut.
Ukur latensi **per satu tiket** (rata-rata 50 prediksi) dan simpan di `docs/evaluation/hasil_pengukuran_latensi.md`. Preprocessing teks di inferensi **harus sama** dengan yang dipakai saat pelatihan (cek dokumentasi Data Engineer/Model Engineer; jangan mengubah sendiri).

**Fase 9 — Menghubungkan prediksi ke sistem tiket**
Saat tiket dibuat: panggil `ml-service` → simpan prediksi + confidence. Aturan bisnis (konfigurabel lewat `Setting`/`.env`):
- confidence kategori < ambang (default 0.70) → `isReviewed=false`, status "Perlu Review", tetap masuk antrean
- prioritas selalu berlabel "Saran AI"; petugas dapat mengubah; nilai final dipakai di dashboard/laporan
- jika service AI gagal/tidak tersedia → tiket tetap tersimpan dengan kategori/prioritas kosong dan masuk antrean manual
- setiap koreksi petugas dicatat di `Correction`

**Fase 10 — Menguji fungsionalitas**
- Web: Vitest untuk logika bisnis (ambang confidence, fallback, filter/query) dan route handler (dengan `mlClient` di-mock); Playwright untuk 1 alur E2E: login → analisis pesan → buat tiket → koreksi → lihat di dashboard/laporan.
- ml-service: pytest untuk endpoint `/predict` dan `/health` (mode mock dan, jika model tersedia, mode asli).
- Uji regresi model: ambil 20 contoh dari `docs/evaluation/errors/errors_B_kategori_IndoBERT.csv` dan 20 contoh benar; pastikan pipeline mengembalikan keluaran konsisten dengan pengujian Tahap 4 (jika model asli tersedia).
- Tulis `docs/testing/laporan_pengujian.md` (tabel kasus uji: ID, skenario, langkah, hasil diharapkan, hasil aktual, status).

### 3. Output akhir yang harus ada
1. Website berjalan dengan dua perintah (atau `npm run dev:all`), tanpa Docker.
2. `README.md`: arsitektur, cara menjalankan, variabel `.env` (web dan ml-service), cara menaruh model, akun demo.
3. Folder `docs/` terisi sesuai struktur (requirements, design, architecture, evaluation, testing).
4. Laporan pengujian dan daftar keterbatasan yang diketahui (termasuk poin 1–4 pada "Temuan yang HARUS memengaruhi desain").

### 4. Aturan kerja
- Jangan memodifikasi atau menghapus isi `docs/evaluation/`, `data/splits/`, dan `ml-service/models/` (read-only).
- Jangan menambahkan Docker kecuali diminta.
- Jangan mengklaim akurasi model di UI selain yang tercantum di berkas evaluasi; jelaskan bahwa skor 1.0 pada Skenario A berasal dari data sintetis.
- Jangan menyimpan data pribadi sungguhan; seed data harus fiktif.
- Setiap fase: kerjakan → jalankan/uji → commit dengan pesan jelas (`feat:`, `docs:`, `test:`).
- Jika ada informasi yang tidak tersedia (path model, panjang token maksimum, preprocessing), buat asumsi yang masuk akal, tulis di `docs/architecture/asumsi.md`, lalu lanjut — jangan berhenti.
- Di akhir, berikan ringkasan: apa yang selesai, apa yang masih memakai mock, dan langkah berikutnya.

---

## STRUKTUR FOLDER

```
ai-ticket-system/
├── README.md
├── package.json                          # skrip dev:all (concurrently)
│
├── docs/
│   ├── evaluation/                       # ← HASIL TAHAP 4 (read-only)
│   │   ├── README.md                     # penjelasan singkat isi folder
│   │   ├── summary/
│   │   │   └── kesimpulan_evaluasi.md
│   │   ├── tables/
│   │   │   ├── tabel_perbandingan_model.csv
│   │   │   └── tabel_perbandingan_model.xlsx
│   │   ├── audit/
│   │   │   └── audit_data_split.csv
│   │   ├── figures/
│   │   │   ├── confusion_matrix/
│   │   │   │   ├── fig_cm_A_kategori.png
│   │   │   │   ├── fig_cm_A_prioritas.png
│   │   │   │   └── fig_cm_B_kategori.png
│   │   │   └── metrics/
│   │   │       ├── fig_metrics_A_kategori.png
│   │   │       ├── fig_metrics_A_prioritas.png
│   │   │       └── fig_metrics_B_kategori.png
│   │   ├── errors/
│   │   │   ├── errors_A_prioritas_TF-IDF__SVM.csv
│   │   │   ├── errors_A_prioritas_BiLSTM.csv
│   │   │   ├── errors_A_prioritas_IndoBERT.csv
│   │   │   ├── errors_B_kategori_TF-IDF__SVM.csv
│   │   │   ├── errors_B_kategori_BiLSTM.csv
│   │   │   └── errors_B_kategori_IndoBERT.csv
│   │   └── hasil_pengukuran_latensi.md   # dibuat di Fase 8
│   ├── data/                             # dari Data Engineer
│   │   ├── fig_cleaning_report.png
│   │   └── fig_profil_dataset.png
│   ├── requirements/                     # Fase 1
│   ├── design/                           # Fase 2
│   ├── architecture/                     # keputusan_teknis, erd, asumsi
│   └── testing/                          # laporan_pengujian.md (Fase 10)
│
├── web/                                  # Next.js + TypeScript + Tailwind + Prisma
│   ├── .env.example                      # DATABASE_URL, ML_SERVICE_URL, AUTH_SECRET, CONFIDENCE_THRESHOLD
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/login/
│   │   │   ├── dashboard/
│   │   │   ├── tickets/                  # daftar + [id]
│   │   │   ├── analisis/
│   │   │   ├── laporan/
│   │   │   └── api/                      # tickets, ai/analyze, dashboard, reports, auth
│   │   ├── components/
│   │   ├── lib/                          # db.ts, mlClient.ts, rules.ts (ambang confidence)
│   │   └── types/
│   ├── tests/                            # Vitest
│   └── e2e/                              # Playwright
│
├── ml-service/                           # satu-satunya bagian Python
│   ├── main.py                           # FastAPI: /predict, /health
│   ├── predictor.py                      # IndoBERT singleton + mock predictor
│   ├── requirements.txt
│   ├── .env.example                      # MODEL_KATEGORI_DIR, MODEL_PRIORITAS_DIR
│   ├── reference/
│   │   └── text_models.py                # preprocessing & definisi model (dari tubes/output)
│   ├── models/                           # JANGAN di-commit (di .gitignore / Git LFS)
│   │   ├── indobert_B_kategori/          # ← PRODUKSI: kategori
│   │   │   ├── config.json
│   │   │   ├── model.safetensors
│   │   │   ├── tokenizer.json
│   │   │   └── tokenizer_config.json
│   │   ├── indobert_A_prioritas/         # ← PRODUKSI: prioritas (4 berkas sama)
│   │   ├── indobert_A_kategori/          # hanya untuk uji pembanding
│   │   └── baseline/                     # opsional
│   │       ├── bilstm_A_kategori.pt
│   │       ├── bilstm_A_prioritas.pt
│   │       ├── bilstm_B_kategori.pt
│   │       ├── svm_A_kategori.joblib
│   │       ├── svm_A_prioritas.joblib
│   │       └── svm_B_kategori.joblib
│   └── tests/                            # pytest
│
├── data/                                 # read-only, JANGAN di-commit
│   └── splits/
│       ├── skenarioA_train.csv
│       ├── skenarioA_val.csv
│       ├── skenarioA_test.csv
│       ├── skenarioB_train.csv
│       ├── skenarioB_val.csv
│       └── skenarioB_test.csv
│
└── scripts/                              # ukur latensi, regresi model
```
