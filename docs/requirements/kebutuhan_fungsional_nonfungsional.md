# Kebutuhan Fungsional & Nonfungsional

Proyek: **AI Customer Service & Ticket Management** (keluhan transportasi, bahasa Indonesia)
Fase: 1 — Perancangan kebutuhan
Sumber angka: `docs/evaluation/` (read-only). Rujukan keputusan: `docs/architecture/keputusan_teknis.md`.

---

## 1. Ruang lingkup

### Termasuk

- Manajemen tiket keluhan: buat, cari, filter, lihat detail, ubah status, catatan penanganan.
- Klasifikasi AI: kategori (6 kelas) dan prioritas (3 kelas) dari teks keluhan.
- Review dan koreksi hasil AI oleh admin; penyimpanan nilai AI asli dan nilai final.
- Dashboard ringkasan dan grafik.
- Halaman analisis teks mandiri ("Analisis Pesan AI").
- Laporan periodik, ekspor CSV, cetak/PDF.
- Panel evaluasi model yang membaca hasil Tahap 4.
- Autentikasi dan otorisasi: hanya peran `admin` yang login; warga memakai portal publik tanpa akun.
- Audit log, log prediksi, data koreksi untuk pelatihan ulang.

### Tidak termasuk (fase ini)

- Pelatihan ulang model otomatis.
- Integrasi kanal eksternal (email, WhatsApp, media sosial).
- Notifikasi push/email.
- Multi-tenant / multi-organisasi.
- Aplikasi mobile native.
- Pembayaran, akuntansi, atau SLA kontrak formal.
- Docker/kubernetes.

---

## 2. Aktor

| Aktor | Deskripsi |
|---|---|
| **Admin** | Menerima, mereview, mengoreksi, menangani tiket, serta mengatur sistem. |
| **Warga** | Tanpa login; mengirim keluhan dan mengecek status tiketnya sendiri lewat portal publik. |
| **Sistem AI** | Service eksternal (`ml-service`) yang memberi prediksi; dapat tidak tersedia. |
| **Pengunjung** | Belum login; hanya dapat melihat halaman login. |

---

## 3. Kebutuhan fungsional

Prioritas: **M** = Must (wajib demo), **S** = Should, **C** = Could.

### F-01 — Autentikasi dan sesi (M)

- Pengguna login dengan email + password.
- Sesi tersimpan aman (cookie HttpOnly) dan berlaku maksimum 8 jam.
- Pengguna logout; sesi kedaluwarsa diarahkan ke `/login`.
- Akun demo tersedia dari seed: `admin@demo.local` (password demo terdokumentasi di README).

**Kriteria penerimaan**

- Login valid → diarahkan ke `/dashboard`.
- Login salah → pesan "Email atau password salah", tidak membocorkan mana yang salah.
- Mengakses halaman terproteksi tanpa sesi → redirect `/login?next=...`.

### F-02 — Dashboard (M)

- Kartu ringkasan: total tiket, tiket baru, perlu review, rata-rata waktu penyelesaian.
- Grafik distribusi kategori, distribusi prioritas, tren tiket per hari.
- Daftar tiket prioritas HIGH terbaru.
- Filter rentang tanggal (default 30 hari terakhir).
- Semua data berasal dari API `/api/dashboard/*`, bukan hard-code.

**Kriteria penerimaan**

- Angka kartu sama dengan hasil query database pada rentang yang dipilih.
- "Perlu review" = tiket `status=BARU` dan `isReviewed=false`.
- Rata-rata waktu penyelesaian hanya menghitung tiket `SELESAI` (waktu selesai − waktu dibuat).
- Grafik menampilkan keadaan kosong yang jelas bila belum ada data.

### F-03 — Daftar tiket (M)

- Kolom: kode, cuplikan teks, moda, kategori final, prioritas final, status, penanda review, tanggal.
- Pencarian teks (kode dan isi keluhan).
- Filter: kategori, prioritas, status, moda transportasi, rentang tanggal.
- Urutan: terbaru, terlama, prioritas, status.
- Pagination (default 10/halaman) dengan informasi jumlah hasil.
- Filter aktif terlihat sebagai chip dan dapat direset.

**Kriteria penerimaan**

- Kombinasi filter + pencarian + urutan + pagination konsisten dan dapat dibagikan lewat URL query.
- Hasil kosong menampilkan pesan + tombol reset filter.
- Query tidak memuat data di luar halaman yang diminta.

### F-04 — Detail tiket (M)

- Menampilkan teks keluhan lengkap, moda, pelapor (fiktif), tanggal, status.
- Menampilkan hasil AI: kategori, prioritas, confidence, probabilitas tiap kelas, versi model,
  waktu prediksi, dan status mock/asli.
- Menampilkan nilai final yang dipakai sistem.
- Form koreksi kategori dan prioritas; alasan koreksi (opsional tetapi disarankan).
- Aksi ubah status dan catatan penanganan.
- Riwayat perubahan (audit log) dengan waktu, aktor, aksi, nilai lama → nilai baru.

**Kriteria penerimaan**

- Nilai AI asli tidak pernah tertimpa saat admin mengoreksi; tersimpan terpisah.
- Setiap koreksi membuat baris `Correction` + `TicketEvent`.
- Setelah koreksi, `isReviewed=true` dan nilai final diperbarui.
- Bila AI tidak tersedia, halaman tetap dapat dibuka dan kategori/prioritas final diisi manual.

### F-05 — Buat tiket baru (M)

- Form: teks keluhan (wajib, 10–2000 karakter), moda transportasi (opsional), nama/ID pelapor fiktif (opsional).
- Saat disimpan: sistem memanggil AI, menyimpan prediksi + confidence, lalu menampilkan hasil.
- Bila AI gagal/timeout: tiket tetap tersimpan dengan kategori/prioritas kosong dan penanda "manual".

**Kriteria penerimaan**

- Validasi Zod di client dan server; pesan galat berbahasa Indonesia dan terhubung ke field.
- Tiket muncul di daftar dan dashboard segera setelah dibuat.
- Tidak ada tiket tersimpan setengah jadi bila AI gagal.
- Prediksi tercatat di `PredictionLog` (input, output, latensi, versi model, is_mock).

### F-06 — Analisis Pesan AI (M)

- Kotak teks + tombol "Analisis".
- Menampilkan kategori, prioritas, confidence tiap kelas (bar), probabilitas semua kelas, dan model yang dipakai.
- Tombol "Buat tiket dari analisis ini" membawa teks + hasil ke form tiket.
- Contoh keluhan siap pakai (2–4 contoh).
- Catatan keterbatasan: prioritas hanya saran; skor Skenario A sintetis tidak mewakili dunia nyata.

**Kriteria penerimaan**

- Analisis tidak menyimpan tiket sampai pengguna menekan "Buat tiket".
- Input kosong / terlalu pendek ditolak dengan pesan jelas.
- Bila service AI mati, muncul banner "AI tidak tersedia" + opsi isi manual.
- Tidak ada klaim akurasi di halaman ini selain rujukan ke panel evaluasi.

### F-07 — Klasifikasi otomatis saat tiket dibuat (M)

- Kategori default = hasil AI; prioritas default = saran AI.
- Nilai final sementara diisi dari AI saat tiket dibuat; `isReviewed=false` sampai admin
  menyetujui/mengoreksi.
- Confidence kategori < ambang (default 0.70) → `isReviewed=false`, badge "Perlu Review".
- Prioritas tidak pernah dianggap final otomatis.
- Bila teks memicu pola rawan (opsional, default aktif), tampilkan hint review.

**Kriteria penerimaan**

- Ambang dibaca dari `Setting`/env, bukan konstanta tersebar.
- Perubahan ambang oleh admin langsung berlaku untuk tiket berikutnya.
- Tiket dengan confidence rendah tetap masuk antrean (tidak hilang).

### F-08 — Review & koreksi (M)

- Admin dapat mengubah kategori final dan prioritas final.
- Sistem menyimpan `kategoriAi`, `prioritasAi`, `confidenceKategori`, `confidencePrioritas`,
  `kategoriFinal`, `prioritasFinal`, `modelVersion`, `isReviewed`.
- Koreksi dicatat di `Correction` untuk pelatihan ulang (teks, label AI, label final, aktor, waktu).
- Alasan koreksi opsional; bila diisi, tampil di audit log.

**Kriteria penerimaan**

- Koreksi kategori dan/atau prioritas masing-masing menghasilkan catatan terpisah.
- Tidak mungkin menyimpan kategori final di luar 6 kelas resmi.
- Aksi koreksi tercatat dengan aktor dan timestamp.

### F-09 — Status dan penanganan (M)

- Alur status: `BARU → DIPROSES → SELESAI` atau `BARU/DIPROSES → DITOLAK`.
- Perubahan status wajib disertai catatan penanganan untuk `SELESAI` dan `DITOLAK`.
- Waktu transisi dicatat untuk metrik penyelesaian.
- Aturan lengkap: `docs/requirements/status_tiket.md`.

**Kriteria penerimaan**

- Transisi tidak valid ditolak (contoh: `SELESAI → BARU`).
- Tiket `DITOLAK` tidak dihitung dalam rata-rata waktu penyelesaian.
- Setiap transisi muncul di riwayat.

### F-10 — Audit log (M)

- Mencatat: pembuatan tiket, perubahan status, koreksi AI, perubahan pengaturan, login gagal (minimal).
- Setiap entri: aktor, aksi, objek, nilai sebelum/sesudah, timestamp, sumber (UI/API).
- Audit log tidak dapat diubah/dihapus dari UI.

**Kriteria penerimaan**

- Detail tiket menampilkan riwayat terurut.
- Perubahan kategori/prioritas menampilkan nilai lama dan baru.

### F-11 — Laporan (M)

- Filter rentang tanggal; ringkasan volume per kategori, prioritas, moda.
- Rata-rata dan median waktu penyelesaian.
- Jumlah koreksi admin atas prediksi AI + persentase terhadap tiket yang direview
  (proxy kualitas model di produksi).
- Cakupan review: jumlah/ persentase tiket yang sudah `isReviewed=true`, agar nilai sementara
  dari AI tidak disalahartikan sebagai keputusan final.
- Ekspor CSV dan cetak/PDF (print stylesheet).
- Panel statis "Evaluasi Model" dari `docs/evaluation/tables/tabel_perbandingan_model.csv`
  (tabel + grafik 3 model) dengan catatan Skenario A sintetis vs B.

**Kriteria penerimaan**

- Angka laporan memakai nilai **final**, bukan nilai AI mentah.
- CSV yang diekspor sesuai filter aktif dan memiliki header berbahasa Indonesia.
- Panel evaluasi tidak menampilkan angka di luar CSV.
- Catatan "Skenario A = data sintetis" terlihat tanpa perlu hover.

### F-12 — Panel evaluasi model (M)

- Menampilkan 9 baris eksperimen dari CSV: eksperimen, model, Accuracy, Precision/Recall/F1 Macro,
  waktu inferensi, ukuran model.
- Grafik perbandingan per eksperimen.
- Catatan metodologis: data uji identik; Skenario B lebih realistis; prioritas tidak andal.
- Tautan/rujukan ke confusion matrix dan daftar kesalahan (tanpa menyalin file).

**Kriteria penerimaan**

- Nilai persis sama dengan CSV (termasuk 4 desimal).
- Tidak ada label "akurasi model kami" di halaman operasional lain.

### F-13 — Pengaturan (S)

- Admin dapat mengubah ambang confidence kategori, mengaktifkan/mematikan hint pola rawan,
  dan melihat status koneksi service AI.
- Perubahan dicatat di audit log.

**Kriteria penerimaan**

- Nilai tersimpan di tabel `Setting`; fallback ke env bila belum ada.
- Perubahan tidak membutuhkan restart web.

### F-14 — Ketersediaan & fallback AI (M)

- Indikator status AI di header (online/offline/mock).
- Bila offline: pembuatan tiket tetap berjalan, kategori/prioritas manual.
- Bila mock: lencana **MODE DEMO** pada hasil AI dan banner peringatan.
- Tombol "Coba lagi" untuk memeriksa `/health`.

**Kriteria penerimaan**

- Kegagalan AI tidak menghasilkan error 500 pada form tiket.
- `is_mock=true` tampil jelas di detail tiket dan laporan kualitas.
- Tidak ada prediksi mock yang diam-diam dianggap asli.

### F-15 — Data demo (S)

- Seed ±50 tiket realistis fiktif berbahasa Indonesia, tersebar pada kategori/prioritas/status.
- Sebagian tiket memiliki confidence rendah dan koreksi untuk memperlihatkan alur review.
- Tidak ada data pribadi sungguhan.

**Kriteria penerimaan**

- `npm run db:seed` dapat dijalankan ulang (idempoten atau reset yang jelas).
- Dashboard dan laporan langsung berisi data bermakna.

### F-16 — Manajemen pengguna (C)

- Admin dapat menambah/menonaktifkan akun admin.
- Tidak ada registrasi publik.

---

## 4. Kebutuhan nonfungsional

### NFR-01 — Performa web

- Halaman daftar/detail/dashboard memuat data dalam **< 1,5 detik** pada data demo (±50 tiket)
  di laptop pengembangan, tanpa menghitung waktu AI.
- Query daftar tiket memakai indeks pada kolom filter (`status`, `kategoriFinal`, `prioritasFinal`,
  `transportMode`, `createdAt`).
- Pagination sisi server; tidak memuat seluruh tabel ke browser.

### NFR-02 — Interaksi dengan AI

- Pemuatan model **sekali saat startup** (singleton); tidak ada `from_pretrained` per request.
- Selama menunggu AI, UI menampilkan status "Menganalisis…" dan tombol dinonaktifkan.
- Timeout klien default 8 detik, retry 1×; kegagalan ditangani sebagai kondisi normal.
- Target p95 latensi `/predict` per tiket diukur di Fase 8 (bukan diklaim dari tabel evaluasi).
- Angka 1,2–2,4 dtk pada `tabel_perbandingan_model.csv` hanya boleh dikutip dengan keterangan
  "pengukuran evaluasi; satuan/cara ukur belum jelas".

### NFR-03 — Keandalan dan fallback

- Service AI gagal → tiket tetap tersimpan; tidak ada kehilangan input pengguna.
- Model tidak tersedia → mock predictor dengan `is_mock=true` dan lencana **MODE DEMO**.
- Database SQLite: gunakan transaksi untuk operasi tiket + audit log + koreksi.
- Tidak ada data yatim: `TicketEvent`/`Correction` selalu terhubung ke tiket.

### NFR-04 — Keamanan

- Password di-hash (bcrypt/argon2), tidak pernah disimpan/log dalam bentuk plaintext.
- Otorisasi dicek di server untuk setiap route handler dan aksi mutasi.
- Validasi input dengan Zod di server; tolak payload berlebih.
- Proteksi dasar: cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi; CSRF untuk mutasi.
- Tidak menampilkan stack trace ke pengguna.

### NFR-05 — Privasi

- Seed dan data demo fiktif; tidak ada NIK, nomor telepon nyata, atau alamat nyata.
- Data teks keluhan tidak dikirim ke pihak ketiga; hanya ke `ml-service` lokal.
- Ekspor CSV hanya untuk pengguna berwenang.

### NFR-06 — Aksesibilitas (WCAG 2.1 AA)

- Kontras teks ≥ 4,5:1 (teks normal) dan ≥ 3:1 (teks besar/ikon).
- Semua input memiliki `<label>` eksplisit; error terhubung via `aria-describedby`.
- Navigasi keyboard penuh; focus ring terlihat; modal mengunci fokus dan dapat ditutup `Esc`.
- Status tidak disampaikan hanya lewat warna: selalu ada teks/ikon.
- Grafik memiliki ringkasan teks/tabel alternatif.
- Mendukung `prefers-reduced-motion`.

### NFR-07 — Responsif

- Target: mobile 360 px, tablet 768 px, desktop 1280 px.
- Sidebar menjadi drawer di < 1024 px; tabel menjadi kartu bertumpuk di < 768 px.
- Tidak ada scroll horizontal pada halaman utama (kecuali tabel dengan wrapper eksplisit).
- Target sentuh ≥ 44×44 px.

### NFR-08 — Bahasa dan konten

- Seluruh UI berbahasa Indonesia; istilah teknis model dijelaskan singkat.
- Format tanggal/waktu Indonesia (WIB), angka desimal dengan koma bila tampil di UI.
- Pesan galat spesifik dan dapat ditindaklanjuti.

### NFR-09 — Auditabilitas dan integritas

- Nilai AI dan nilai final terpisah; nilai AI tidak diubah setelah tersimpan.
- Semua mutasi penting memiliki jejak audit.
- `PredictionLog` menyimpan input, output, latensi, versi model, `is_mock`, timestamp.
- Data koreksi tidak dihapus saat tiket diarsipkan (bila arsip diterapkan).

### NFR-10 — Portabilitas

- Skema Prisma tidak memakai fitur eksklusif SQLite; pindah ke PostgreSQL/MySQL hanya
  mengganti `provider` + `DATABASE_URL`.
- Semua konfigurasi lewat `.env`; tidak ada path absolut di kode.
- Tanpa Docker; dua perintah utama + `npm run dev:all`.

### NFR-11 — Maintainability dan pengujian

- TypeScript strict; logika bisnis di `web/src/lib/` (bukan di komponen).
- Unit test (Vitest) untuk ambang confidence, fallback, filter/query, dan aturan status.
- E2E (Playwright) minimal satu alur: login → analisis → buat tiket → koreksi → dashboard/laporan.
- pytest untuk `/predict` dan `/health` (mock dan model asli bila tersedia).
- Uji regresi model 20 salah + 20 benar dari daftar errors Tahap 4 (Fase 10).

### NFR-12 — Sumber daya model

- Dua model IndoBERT ±950 MB total; RAM minimum 4 GB.
- Device otomatis CPU/GPU (`torch.cuda.is_available()`).
- Inferensi memakai `torch.no_grad()`.
- Dokumentasikan kebutuhan RAM/GPU dan cara mengambil model di README.

### NFR-13 — Observabilitas

- `/health` melaporkan status model kategori/prioritas, versi, device, `is_mock`.
- Log server mencatat request AI yang gagal (tanpa menyimpan teks penuh bila tidak perlu).
- Dashboard menampilkan status koneksi AI, bukan hanya di log.

### NFR-14 — Kejujuran angka

- Tidak ada angka performa yang dikarang.
- Angka hanya bersumber dari `docs/evaluation/tables/tabel_perbandingan_model.csv` dan summary.
- Skor 1.0 Skenario A selalu disertai keterangan "data sintetis".
- Tidak mengklaim akurasi dunia nyata dari data sintetis.

### NFR-15 — Pemeliharaan data

- Ekspor CSV untuk tiket dan laporan.
- Seed dapat diulang; migrasi Prisma tersedia.
- Backup `dev.db` cukup dengan menyalin berkas (didokumentasikan).

---

## 5. Keterlacakan temuan evaluasi → kebutuhan

| Temuan evaluasi | Kebutuhan yang terpengaruh |
|---|---|
| Skenario A skor 1.0 = data sintetis | F-12, NFR-14; larangan klaim akurasi di UI operasional |
| Skenario B lebih realistis (IndoBERT 0.7778) | F-07, F-12; pemilihan model kategori B |
| Prioritas F1-Macro ≈ 0.48, LOW/MEDIUM tertukar | F-06, F-07, F-08; label "Saran AI", koreksi wajib |
| 134/589 kesalahan kategori terpola (39/45/28+17) | F-07 hint pola rawan, F-04 review, F-08 koreksi |
| Confidence + review manual diperlukan | F-07, F-08, F-13, NFR-02 |
| Koreksi disimpan untuk pelatihan ulang | F-08, NFR-09 |
| Model ±950 MB, muat sekali | NFR-02, NFR-12 |
| Fallback bila model tidak tersedia | F-14, NFR-03 |
| Audit split: 261 passenger_id beririsan, 0 teks | F-12 catatan metodologis |

---

## 6. Batasan proyek

- Read-only: `docs/evaluation/`, `data/splits/`, `ml-service/models/`.
- Jangan commit model/dataset besar; gunakan `.gitignore`.
- Tanpa Docker.
- Satu fase per sesi; uji lalu commit.
- Tidak ada data pribadi nyata.
- Python hanya di `ml-service/`.

---

## 7. Definisi selesai (Definition of Done) per fase

- Kode/dokumen sesuai fase, berbahasa Indonesia untuk UI.
- Tidak ada angka performa baru tanpa sumber.
- Lint/typecheck lulus (bila kode).
- Uji manual alur utama lulus.
- Asumsi baru dicatat di `docs/architecture/asumsi.md`.
- Commit dengan pesan `feat:`, `docs:`, atau `test:`.
