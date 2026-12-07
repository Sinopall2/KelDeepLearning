# Wireframe Halaman

Wireframe tingkat rendah (low-fidelity) untuk seluruh halaman. Fokus pada hierarki informasi,
posisi komponen, dan perilaku responsif. Token visual ada di `docs/design/design_tokens.md`;
spesifikasi komponen di `docs/design/komponen_ui.md`; aturan tampilan AI di
`docs/design/pola_tampilan_ai.md`.

Legenda: `[ ]` tombol, `( )` input, `{ }` badge/chip, `▾` dropdown, `≡` menu mobile.

---

## 0. Kerangka aplikasi (App Shell)

### Desktop (≥ 1024 px)

```
+----------------------+-------------------------------------------------------------------+
|  AI Ticket           |  Dashboard / Tiket / ...              {AI aktif}   Rina ▾        |
|  Customer Service    +-------------------------------------------------------------------+
|                      |                                                                   |
|  ≡ Dashboard         |   <judul halaman>                              [aksi utama]       |
|  ≡ Tiket             |   <deskripsi singkat / breadcrumb>                                |
|  ≡ Analisis          |                                                                   |
|  ≡ Laporan           |   <konten>                                                        |
|  ≡ Pengaturan *      |                                                                   |
|                      |                                                                   |
|  ------------------  |                                                                   |
|  Budi (Admin)        |                                                                   |
|  [Keluar]            |                                                                   |
+----------------------+-------------------------------------------------------------------+
   sidebar 256 px                        konten, max-width 1280 px, padding 24–32 px
```

- `*` menu Pengaturan hanya tampil untuk admin.
- Badge AI di topbar: `{AI aktif}` hijau, `{AI tidak tersedia}` merah, `{MODE DEMO}` amber.
- Topbar sticky; sidebar sticky pada desktop.
- Breadcrumb muncul di halaman detail.

### Mobile (< 1024 px)

```
+--------------------------------------+
| ≡  AI Ticket              {AI}  Rina |
+--------------------------------------+
|  Dashboard                           |
|  [7 hari ▾]              [Muat ulang]|
|  +--------------+ +--------------+   |
|  | Total        | | Baru         |   |
|  +--------------+ +--------------+   |
|  +--------------+ +--------------+   |
|  | Perlu review | | Rata-rata    |   |
|  +--------------+ +--------------+   |
|  ...                                 |
+--------------------------------------+
```

- Sidebar menjadi drawer dari kiri; tertutup setelah navigasi.
- Kartu statistik 2 kolom; grafik full width; tabel menjadi kartu.

---

## 1. Halaman Login — `/login`

```
+-------------------------------------------------------------+
|                                                             |
|                  +-----------------------+                  |
|                  |   AI Ticket           |                  |
|                  |   Customer Service    |                  |
|                  |                       |                  |
|                  |   Masuk ke akun       |                  |
|                  |   (Email           )  |                  |
|                  |   (Password        )  |                  |
|                  |   [ Masuk           ] |                  |
|                  |                       |                  |
|                  |   Akun demo:          |                  |
|                  |   admin@demo.local    |                  |
|                  |                       |                  |
|                  |   [← Beranda publik]  |                  |
|                  +-----------------------+                  |
|                                                             |
+-------------------------------------------------------------+
```

- Kartu max-width 400 px, di tengah; di mobile padding 16 px.
- Error di atas tombol: "Email atau password salah."
- Loading: tombol "Memproses…" dan disabled.
- Tidak ada tautan lupa password/registrasi pada demo.
- `autocomplete="username"` / `"current-password"`; label eksplisit.

---

## 2. Dashboard — `/dashboard`

```
+-------------------------------------------------------------------------------+
| Dashboard                                              [7 hari ▾]  [Muat ulang]|
| Ringkasan tiket layanan transportasi                                          |
|                                                                               |
| +-------------+ +-------------+ +-------------+ +-------------+               |
| | Total tiket | | Tiket baru  | | Perlu review| | Rata-rata   |               |
| |     52      | |     18      | |      7      | | 6j 12m      |               |
| | +12% vs ... | | 5 hari ini  | | 3 confidence| | 41 selesai  |               |
| +-------------+ +-------------+ +-------------+ +-------------+               |
|                                                                               |
| +-------------------------------+ +-------------------------------+           |
| | Distribusi Kategori (donut)   | | Distribusi Prioritas (bar)    |           |
| |  FASILITAS        8           | |  HIGH    ███████ 9            |           |
| |  INFORMASI_...    6           | |  MEDIUM  ██████████ 20        |           |
| |  KEAMANAN        10           | |  LOW     ████████ 16          |           |
| |  ...                          | |  (label "final")              |           |
| +-------------------------------+ +-------------------------------+           |
|                                                                               |
| +---------------------------------------------------------------------------+ |
| | Tren Tiket per Hari (line/area)                                           | |
| |   ▲                                                                       | |
| |   │      ╭─╮                                                              | |
| |   │  ╭───╯ ╰─╮                                                            | |
| |   └──┴───────┴──────────────────────────────────────────► tanggal         | |
| +---------------------------------------------------------------------------+ |
|                                                                               |
| +---------------------------------------------------------------------------+ |
| | Tiket Prioritas HIGH Terbaru                              [Lihat semua →]   | |
| | Kode        Keluhan (ringkas)              Kategori     Status    Waktu    | |
| | TKT-...01   Bagasi rusak setelah tiba...   KEAMANAN     {BARU}    08:12    | |
| | TKT-...02   Pengemudi menolak...           PELAYANAN   {DIPROSES} 07:40    | |
| +---------------------------------------------------------------------------+ |
+-------------------------------------------------------------------------------+
```

- Kartu "Perlu review" dapat diklik → `/tickets?status=BARU&review=needed`.
- "Rata-rata" menampilkan definisi singkat di tooltip/info: hanya tiket SELESAI.
- Grafik prioritas memakai nilai **final**; label sumbu "Prioritas final".
  Sertakan keterangan kecil: "Termasuk nilai sementara AI untuk tiket yang belum direview."
- Empty state: "Belum ada tiket pada rentang ini" + tombol "Buat tiket".
- Loading: skeleton kartu dan chart (bukan spinner penuh halaman).
- Error API: kartu "Gagal memuat data" + tombol "Coba lagi"; chart lain tetap tampil bila memungkinkan.
- Mobile: kartu 2 kolom; chart ditumpuk; daftar HIGH menjadi kartu.

---

## 3. Daftar Tiket — `/tickets`

```
+-------------------------------------------------------------------------------+
| Tiket                                                    [+ Buat tiket]       |
| 52 tiket ditemukan                                                          |
|                                                                               |
| (Cari kode atau isi keluhan...                    )  [Filter ▾]  [Reset]     |
| {Status: BARU ×} {Kategori: KEAMANAN ×} {Prioritas: HIGH ×}                    |
|                                                                               |
| +---------------------------------------------------------------------------+ |
| | Kode       Keluhan                Moda    Kategori     Prioritas  Status  | |
| | TKT-...01  Bagasi rusak setelah.. PESAWAT KEAMANAN     {HIGH}     {BARU}  | |
| |            {Perlu Review} 08:12                                [Buka →]  | |
| | ------------------------------------------------------------------------- | |
| | TKT-...02  Pengemudi menolak...   ANGKOT  PELAYANAN    {MEDIUM}   {DIPROSES}| |
| |            07:40                                                [Buka →]  | |
| +---------------------------------------------------------------------------+ |
|                                                                               |
| Urutkan: [Terbaru ▾]        Tampilkan: [10 ▾]        < 1 2 3 ... 6 >          |
+-------------------------------------------------------------------------------+
```

Filter panel (desktop: baris kedua; mobile: drawer):

```
+---------------------------+
| Filter                    |
| Status      [Semua ▾]     |
| Kategori    [Semua ▾]     |
| Prioritas   [Semua ▾]     |
| Moda        [Semua ▾]     |
| Tanggal     [dd/mm - dd/mm]|
| [Terapkan]   [Reset]      |
+---------------------------+
```

- Pencarian: debounce 300 ms; mempertahankan filter lain.
- Badge "Perlu Review" muncul di bawah cuplikan teks.
- Kolom prioritas selalu berlabel kecil "Saran AI" bila belum direview.
- Baris dapat diklik ( seluruh baris) dan memiliki tautan "Buka" untuk keyboard.
- Mobile: setiap tiket menjadi kartu dengan label nilai (bukan tabel horizontal).
- Empty state: "Tidak ada tiket yang cocok" + "Reset filter" + "Buat tiket".
- Loading: skeleton 5 baris.
- Jumlah hasil diumumkan lewat `aria-live="polite"`.

---

## 4. Detail Tiket — `/tickets/[id]`

```
+-------------------------------------------------------------------------------+
| < Kembali ke tiket     TKT-20261205-0001         {BARU}  {Perlu Review}       |
| Dibuat 05 Des 2026 08:12 · PESAWAT · Pelapor: Sari (fiktif)                   |
+-------------------------------------------------------------------------------+
| +---------------------------------------------+ +---------------------------+ |
| | Keluhan                                     | | Tindakan                  | |
| | Bagasi saya diterima dalam kondisi rusak    | | Status: [BARU ▾]          | |
| | setelah tiba di terminal...                 | | [Mulai proses]            | |
| |                                             | | [Tolak tiket]             | |
| |                                             | +---------------------------+ |
| | ------------------------------------------- | | Hasil AI                  | |
| | Hasil AI vs Nilai Final                     | | Kategori: {KEAMANAN}      | |
| | +---------------------+ +-----------------+ | | Confidence: ███████ 0,91  | |
| | | AI (asli)           | | Final (dipakai) | | | Prioritas: {HIGH}         | |
| | | Kategori: KEAMANAN  | | Kategori: ...   | | | {Saran AI} 0,55           | |
| | | Prioritas: HIGH     | | Prioritas: ...  | | | Model: indobert_B_...     | |
| | | Confidence: 0,91    | |                 | | | Waktu: 1,8 dtk           | |
| | +---------------------+ +-----------------+ | | [Lihat probabilitas ▾]    | |
| |                                             | +---------------------------+ |
| | [ Koreksi kategori/prioritas ]              | | Pola rawan (jika ada)     | |
| |                                             | | "bagasi rusak" → periksa  | |
| | ------------------------------------------- | +---------------------------+ |
| | Penanganan                                  | | Riwayat                   | |
| | (Tulis catatan penanganan...)               | | 08:12 dibuat oleh Rina    | |
| | [Simpan catatan]                            | | 08:15 dikoreksi ...       | |
| |                                             | | [Lihat semua]             | |
| +---------------------------------------------+ +---------------------------+ |
+-------------------------------------------------------------------------------+
```

- Dua kolom: konten utama 2/3, panel samping 1/3 (sticky di desktop).
- Mobile: satu kolom; panel "Hasil AI" dan "Tindakan" muncul setelah teks keluhan.
- Form koreksi (modal/inline):

```
+-------------------------------------------+
| Koreksi hasil AI                          |
| Kategori final  [KEAMANAN ▾]              |
| Prioritas final [HIGH ▾]                  |
| Alasan (opsional)                         |
| (                                     )   |
| ℹ Nilai AI tetap disimpan untuk audit.    |
| [Batal]                    [Simpan koreksi]|
+-------------------------------------------+
```

- Probabilitas semua kelas dalam bar horizontal + angka (bisa dilipat).
- Tombol status dinonaktifkan bila prasyarat belum terpenuhi, dengan tooltip alasan.
- Catatan wajib untuk SELESAI/DITOLAK; hitungan karakter terlihat.
- Konflik update: banner "Tiket telah diperbarui admin lain. Muat ulang."
- AI tidak tersedia: panel Hasil AI menampilkan "Tidak ada prediksi" + form manual;
  lencana `manual`; tombol "Coba lagi".

---

## 5. Buat Tiket — `/tickets/baru`

```
+-------------------------------------------------------------------------------+
| Buat Tiket Baru                                                               |
|                                                                               |
| +---------------------------------------------+ +---------------------------+ |
| | Teks keluhan *                              | | Pratinjau AI (opsional)   | |
| | (                                           | | Setelah disimpan, hasil   | |
| | (  Tulis keluhan sedetail mungkin...        | | AI akan tampil di detail. | |
| | (                                           | |                           | |
| | 0/2000                                      | | ℹ Prioritas hanya saran.  | |
| |                                             | +---------------------------+ |
| | Moda transportasi                           |                               |
| | [Pilih moda ▾]  (PESAWAT/ANGKOT/BUS/...)    |                               |
| |                                             |                               |
| | Nama pelapor (opsional, fiktif)             |                               |
| | (                                       )   |                               |
| |                                             |                               |
| | ℹ Tiket tetap dapat dibuat bila AI mati.    |                               |
| | [Batal]                        [Simpan tiket]|                               |
| +---------------------------------------------+                               |
+-------------------------------------------------------------------------------+
```

- Setelah submit: tombol "Menyimpan…" → redirect ke detail tiket.
- Bila AI gagal: tetap redirect, tampilkan banner di detail.
- Bila datang dari halaman analisis: teks + moda terisi, hasil AI ditampilkan sebagai referensi
  (belum tersimpan).
- Validasi inline di bawah field; ringkasan error di atas form + fokus ke field pertama.

---

## 6. Analisis Pesan AI — `/analisis`

```
+-------------------------------------------------------------------------------+
| Analisis Pesan AI                                                             |
| Uji teks keluhan sebelum membuat tiket. Prioritas hanya saran AI.              |
|                                                                               |
| +---------------------------------------------+ +---------------------------+ |
| | Teks keluhan                                | | Hasil Analisis            | |
| | (                                           | | Kategori                  | |
| | (  Tempel atau tulis keluhan...             | | {KEAMANAN}      0,91      | |
| | (                                           | | ████████████████████░     | |
| |                                             | |                           | |
| | Contoh:                                     | | Prioritas (Saran AI)      | |
| | [Bagasi rusak] [Keterlambatan] [Kebersihan] | | {HIGH}          0,55      | |
| |                                             | | ███████████░░░░░░░░░      | |
| | [ Analisis ]                                | |                           | |
| |                                             | | Probabilitas kategori     | |
| |                                             | | FASILITAS       0,01      | |
| |                                             | | KEAMANAN        0,91 ███  | |
| |                                             | | ...                       | |
| |                                             | |                           | |
| |                                             | | Model: indobert_B_...     | |
| |                                             | | Waktu: 1,8 dtk            | |
| |                                             | | [Buat tiket dari ini]     | |
| +---------------------------------------------+ +---------------------------+ |
|                                                                               |
| Catatan: Hasil AI dapat salah. Prioritas F1-Macro ≈ 0,48 (lihat Evaluasi).     |
+-------------------------------------------------------------------------------+
```

- Tombol "Analisis" disabled saat kosong/loading; label berubah "Menganalisis…".
- Hasil muncul di panel kanan (desktop) atau di bawah input (mobile), dengan `aria-live`.
- Bila AI offline: panel hasil diganti banner + tombol "Coba lagi"; input tetap bisa disalin.
- Tautan "lihat Evaluasi Model" → `/laporan#evaluasi-model`.
- Tidak ada angka akurasi di halaman ini.

---

## 7. Laporan — `/laporan`

```
+-------------------------------------------------------------------------------+
| Laporan                                                                       |
| (01/11/2026) - (30/11/2026)   [Terapkan]   [Ekspor CSV] [Cetak]              |
|                                                                               |
| +-------------+ +-------------+ +-------------+ +-------------+               |
| | Total tiket | | Selesai     | | Ditolak     | | Rata-rata   |               |
| |     52      | |     41      | |      3      | | 6j 12m      |               |
| +-------------+ +-------------+ +-------------+ +-------------+               |
|                                                                               |
| +-------------------------------+ +-------------------------------+           |
| | Volume per Kategori           | | Volume per Prioritas Final    |           |
| +-------------------------------+ +-------------------------------+           |
| +-------------------------------+ +-------------------------------+           |
| | Volume per Moda               | | Waktu Penyelesaian (median)   |           |
| +-------------------------------+ +-------------------------------+           |
|                                                                               |
| +---------------------------------------------------------------------------+ |
| | Kualitas AI di Produksi                                                   | |
| | Tiket direview: 38   Koreksi kategori: 9 (23,7%)   Koreksi prioritas: 14  | |
| | ℹ Ini proxy koreksi admin, bukan F1.                                    | |
| +---------------------------------------------------------------------------+ |
|                                                                               |
| +---------------------------------------------------------------------------+ |
| | #evaluasi-model — Evaluasi Model (Tahap 4)                                | |
| | Skenario A - Kategori | SVM 1.0000 | BiLSTM 1.0000 | IndoBERT 1.0000       | |
| | ... (tabel 9 baris + grafik)                                              | |
| | ⚠ Skenario A memakai data sintetis; skor 1.0 bukan akurasi dunia nyata.   | |
| | Skenario B lebih realistis: IndoBERT F1 0.7778.                           | |
| +---------------------------------------------------------------------------+ |
+-------------------------------------------------------------------------------+
```

- Filter tanggal memengaruhi seluruh laporan dan ekspor.
- Cetak: sembunyikan sidebar/topbar/tombol; tampilkan header laporan + periode + waktu cetak.
- CSV: kolom berbahasa Indonesia, UTF-8, delimiter koma, nama file `laporan-tiket-YYYYMMDD-YYYYMMDD.csv`.
- Panel evaluasi statis; nilai persis CSV; tautan ke gambar confusion matrix (read-only).
- Angka koreksi dihitung dari nilai final vs nilai AI, bukan dari teks.
- Mobile: kartu 2 kolom, grafik ditumpuk, tabel evaluasi dapat di-scroll dalam wrapper.

---

## 8. Pengaturan — `/pengaturan` (admin)

```
+-------------------------------------------------------------------------------+
| Pengaturan                                                                    |
|                                                                               |
| +---------------------------------------------+ +---------------------------+ |
| | Ambang confidence kategori                  | | Status Layanan AI         | |
| | (0,70)  [Simpan]                            | | {AI aktif}                | |
| | ℹ Kategori < ambang → Perlu Review.         | | Model: indobert_B_...     | |
| |                                             | | Device: cpu               | |
| | [x] Tampilkan hint pola rawan               | | [Cek kesehatan]           | |
| |                                             | +---------------------------+ |
| +---------------------------------------------+                               |
+-------------------------------------------------------------------------------+
```

- Validasi 0,00–1,00; pesan "Nilai harus antara 0 dan 1".
- Perubahan tercatat di audit log dan langsung berlaku.
- Tombol simpan disabled bila tidak ada perubahan.

---

## 9. Keadaan global

| Keadaan | Tampilan |
|---|---|
| Loading halaman | Skeleton sesuai layout; tanpa layout shift besar |
| Loading aksi | Tombol disabled + spinner kecil + teks "Menyimpan…" |
| Empty | Ikon/ilustrasi ringan + penjelasan + aksi utama |
| Error data | Kartu error + "Coba lagi"; tidak menampilkan stack trace |
| AI offline | Banner kuning/merah di atas konten + aksi "Coba lagi" |
| MODE DEMO | Banner amber persisten + lencana pada setiap hasil AI |
| Sesi habis | Redirect login + pesan "Sesi berakhir, silakan masuk kembali." |
| 403 | Halaman "Akses ditolak" + tautan kembali ke dashboard |
| 404 | Halaman "Tidak ditemukan" + tautan ke daftar tiket |

---

## 10. Ringkasan responsif

| Halaman | Desktop | Tablet | Mobile |
|---|---|---|---|
| Shell | Sidebar tetap | Sidebar drawer | Drawer + topbar ringkas |
| Dashboard | Kartu 4 kolom, chart 2 kolom | Kartu 2 kolom, chart 1 kolom | Kartu 2 kolom, chart 1 kolom |
| Daftar tiket | Tabel penuh | Tabel + filter drawer | Kartu tiket + filter drawer |
| Detail tiket | 2 kolom (2/3 + 1/3) | 2 kolom sempit | 1 kolom |
| Analisis | 2 kolom | 2 kolom sempit | 1 kolom (hasil di bawah) |
| Laporan | Chart 2 kolom | Chart 1–2 kolom | 1 kolom, tabel scroll |
| Form | 2 kolom | 1–2 kolom | 1 kolom, tombol full width |
| Portal publik | 2 kolom kartu | 2 kolom kartu | 1 kolom, tombol full width |

---

## 11. Beranda publik — `/`

```
+-----------------------------------------------------------------------+
| AI Ticket · Layanan Keluhan Transportasi                              |
| [Sampaikan Keluhan] [Cek Status]                    [Login Admin]      |
+-----------------------------------------------------------------------+
|                                                                       |
|  LAYANAN KELUHAN TRANSPORTASI                                         |
|  Sampaikan keluhan Anda, pantau penanganannya.                        |
|  [ Sampaikan Keluhan ]  [ Cek Status Tiket ]                          |
|                                                                       |
|  +---------------------------+  +---------------------------+         |
|  | Untuk Warga               |  | Untuk Admin Layanan       |         |
|  | • kirim tanpa akun        |  | • tinjau tiket            |         |
|  | • simpan kode + token     |  | • koreksi hasil AI        |         |
|  | • cek status kapan saja   |  | • dashboard & laporan     |         |
|  |                           |  | [ Login Admin ]           |         |
|  +---------------------------+  +---------------------------+         |
|                                                                       |
|  ! Jangan mencantumkan data sensitif (NIK, nomor kartu, alamat).      |
+-----------------------------------------------------------------------+
```

- Dua pintu utama terlihat di atas lipatan layar.
- Jika admin sudah login, kartu admin menampilkan tautan **Buka Dashboard**.
- Tanpa sidebar admin; hanya header publik dan footer.

---

## 12. Form keluhan publik — `/keluhan`

```
+-----------------------------------------------------------------------+
| ← Kembali ke beranda                                                  |
| Sampaikan Keluhan                                                     |
| Isi formulir berikut… tidak perlu membuat akun.                       |
|                                                                       |
| +-------------------------------------------------------------------+ |
| | Nama *                  | Kontak (opsional)                       | |
| | (                    )  | (                                     )  | |
| |                         |                                        | |
| | Moda transportasi       |                                        | |
| | (Pilih moda ▾)          |                                        | |
| |                                                                   | |
| | Teks keluhan *                                 20/1000           | |
| | (                                                             )   | |
| | (                                                             )   | |
| | ! Jangan mencantumkan data sensitif.                              | |
| |                                                                   | |
| |                              [ Batal ]  [ Kirim keluhan ]         | |
| +-------------------------------------------------------------------+ |
+-----------------------------------------------------------------------+
```

Setelah sukses:

```
+-----------------------------------------------------------------------+
| ✓ Keluhan berhasil dikirim                                            |
| Kode tiket:  TKT-20261207-0001                                        |
| Token:       Xy7… (acak)                         [ Salin token ]      |
| Simpan token ini; hanya ditampilkan sekali.                           |
| [ Cek status tiket ]  [ Kirim keluhan lain ]                          |
+-----------------------------------------------------------------------+
```

- Field honeypot tersembunyi; tidak terlihat dan tidak dapat difokus keyboard.
- Batas teks 20–1000 karakter; penghitung karakter di kanan bawah.
- Token **tidak** dimasukkan ke URL tautan cek status.

---

## 13. Cek status publik — `/cek-status`

```
+-----------------------------------------------------------------------+
| ← Kembali ke beranda                                                  |
| Cek Status Tiket                                                      |
| Masukkan kode tiket dan token yang Anda terima.                       |
|                                                                       |
| +-------------------------------------------------------------------+ |
| | Kode tiket *   ( TKT-20261207-0001                             )  | |
| | Token status * (                                               )  | |
| |                              [ Cek status ]                       | |
| +-------------------------------------------------------------------+ |
|                                                                       |
| +-------------------------------------------------------------------+ |
| | Kode tiket: TKT-20261207-0001                  { Diproses }        | |
| | ----------------------------------------------------------------- | |
| | Catatan publik:                                                   | |
| | Keluhan sedang ditangani oleh admin layanan.                      | |
| +-------------------------------------------------------------------+ |
+-----------------------------------------------------------------------+
```

- Hasil hanya memuat kode, status, dan catatan publik.
- Nama, kontak, teks penuh, hasil AI, dan aktor tidak pernah ditampilkan.
- Kode/token salah → pesan generik yang sama.
