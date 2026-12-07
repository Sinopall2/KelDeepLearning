# User Stories

Format: **Sebagai** [peran], **saya ingin** [aksi], **agar** [manfaat].
Prioritas: **M** (Must) / **S** (Should) / **C** (Could). Fase merujuk rencana 10 fase.

---

## Persona ringkas

| Persona | Kebutuhan utama |
|---|---|
| **Budi — Admin Layanan** | Menangani tiket, melihat saran AI, mengoreksi bila salah, memantau kualitas, dan mengekspor laporan. |
| **Rina — Admin Baru** | Antarmuka jelas, label berbahasa Indonesia, tidak takut salah karena ada audit log. |
| **Sari — Warga** | Mengirim keluhan tanpa akun dan mengecek status dengan kode + token dengan aman. |
| **Agus — Warga Lanjut Usia** | Form sederhana, teks besar, dan petunjuk yang tidak membingungkan. |

---

## Epik 1 — Masuk dan orientasi admin

### US-01 — Login admin (M, Fase 3–4)
Sebagai admin, saya ingin masuk dengan email dan password agar hanya staf berwenang yang dapat mengakses data tiket.

- Halaman `/login` memiliki label email & password, tombol "Masuk", dan pesan galat yang jelas.
- Login berhasil → `/dashboard`; login gagal → pesan "Email atau password salah".
- Sesi kedaluwarsa mengarahkan kembali ke login dengan `next` URL.

### US-02 — Melihat status koneksi AI (M, Fase 3)
Sebagai admin, saya ingin melihat apakah layanan AI sedang aktif, mati, atau mode demo agar saya tahu apakah hasil klasifikasi dapat dipercaya.

- Indikator di header: "AI aktif", "AI tidak tersedia", atau "MODE DEMO".
- Klik indikator membuka detail versi model dan device.
- Saat offline, ada petunjuk bahwa tiket tetap dapat dibuat manual.

### US-03 — Orientasi dashboard (M, Fase 3)
Sebagai admin, saya ingin melihat ringkasan tiket pada satu layar agar tahu pekerjaan apa yang harus didahulukan.

- Empat kartu: total, baru, perlu review, rata-rata penyelesaian.
- Daftar tiket HIGH terbaru dengan tautan ke detail.
- Filter rentang tanggal 7/30/90 hari.

---

## Epik 2 — Portal publik warga

### US-W1 — Mengirim keluhan tanpa akun (M, Fase 11)
Sebagai warga, saya ingin mengirim keluhan lewat halaman publik tanpa membuat akun agar prosesnya cepat dan sederhana.

- `/keluhan` memiliki nama (wajib), kontak (opsional), moda transportasi (opsional), dan teks 20–1000 karakter.
- Ada catatan "jangan mencantumkan data sensitif".
- Setelah kirim, saya menerima kode tiket, token acak, dan tautan cek status (token tidak dimasukkan ke URL).

### US-W2 — Mengecek status tiket sendiri (M, Fase 11)
Sebagai warga, saya ingin mengecek status tiket dengan kode dan token agar tahu perkembangan keluhan saya.

- `/cek-status` hanya menampilkan status dan catatan publik.
- Nama, kontak, teks penuh, dan hasil AI tidak ditampilkan.
- Kode/token salah menghasilkan pesan generik tanpa membocorkan data.

### US-W3 — Tidak melihat data orang lain (M, Fase 11)
Sebagai warga, saya ingin portal publik tidak membuka daftar tiket atau dashboard agar privasi pelapor lain terjaga.

- `/`, `/keluhan`, `/cek-status`, dan `/login` adalah satu-satunya halaman publik.
- Semua halaman admin dan endpoint `/api/*` selain publik menolak akses tanpa sesi.

### US-W4 — Tetap aman dari bot dan spam (S, Fase 11)
Sebagai pengelola, saya ingin endpoint publik dibatasi agar tidak dibanjiri kiriman palsu.

- Honeypot, validasi Zod, batas panjang, sanitasi input, dan rate limit per IP.
- Pesan error generik tanpa detail internal.

---

## Epik 3 — Membuat dan menganalisis tiket (admin)

### US-04 — Membuat tiket dari keluhan (M, Fase 4/9)
Sebagai admin, saya ingin membuat tiket dari teks keluhan agar keluhan tercatat dan diklasifikasi.

- Form memiliki teks (wajib), moda (opsional), dan identitas pelapor fiktif (opsional).
- Setelah simpan, tiket tampil dengan kategori & prioritas saran AI.
- Bila AI gagal, tiket tetap tersimpan dan diberi penanda manual.
- Kode tiket dihasilkan otomatis (format `TKT-YYYYMMDD-NNNN`).

### US-05 — Mencoba analisis sebelum membuat tiket (M, Fase 5)
Sebagai admin, saya ingin menganalisis teks keluhan tanpa langsung menyimpannya agar saya bisa memastikan teks sudah lengkap.

- Tombol "Analisis" menampilkan kategori, prioritas, confidence, dan probabilitas tiap kelas.
- Tidak ada tiket yang dibuat sampai saya menekan "Buat tiket dari analisis ini".
- Teks dan hasil terbawa ke form tiket.

### US-06 — Memakai contoh keluhan (S, Fase 5)
Sebagai admin baru, saya ingin memakai contoh keluhan agar dapat mencoba fitur tanpa mengetik.

- Tersedia 2–4 contoh siap pakai (mis. bagasi rusak, keterlambatan, kebersihan).
- Klik contoh mengisi kotak teks; pengguna tetap harus menekan "Analisis".

### US-07 — Melihat keterbatasan AI (M, Fase 5)
Sebagai admin, saya ingin diberi tahu bahwa prioritas hanya saran dan skor tinggi pada data sintetis bukan jaminan agar saya tidak menelan hasil AI mentah-mentah.

- Catatan tetap terlihat di halaman analisis dan detail tiket.
- Tidak ada klaim akurasi di halaman operasional.
- Tautan ke panel evaluasi model untuk angka lengkap.

---

## Epik 4 — Menemukan dan menangani tiket (admin)

### US-08 — Mencari tiket (M, Fase 4)
Sebagai admin, saya ingin mencari tiket berdasarkan kode, isi keluhan, atau nama pelapor agar tiket lama cepat ditemukan.

- Kotak pencarian dengan debounce; hasil diperbarui tanpa reload penuh.
- Pencarian tidak peka huruf besar/kecil.
- Kata kunci tetap terlihat dan dapat dihapus.

### US-09 — Memfilter tiket (M, Fase 4)
Sebagai admin, saya ingin memfilter berdasarkan kategori, prioritas, status, moda, sumber, dan tanggal agar fokus pada antrean tertentu.

- Filter dapat dikombinasikan; jumlah hasil ditampilkan.
- Filter tercermin di URL sehingga dapat dibagikan.
- Tombol "Reset filter" tersedia saat ada filter aktif.

### US-10 — Mengurutkan dan berpindah halaman (M, Fase 4)
Sebagai admin, saya ingin mengurutkan dan membagi hasil ke halaman agar daftar besar tetap nyaman.

- Urutan: terbaru, terlama, prioritas, status.
- Pagination 10/25/50 per halaman; halaman aktif terlihat.
- Data tidak dimuat seluruhnya ke browser.

### US-11 — Membaca detail tiket (M, Fase 4)
Sebagai admin, saya ingin melihat teks lengkap dan konteks tiket agar dapat menilai keluhan.

- Menampilkan teks, moda, sumber (Warga/Admin), nama pelapor, kontak (bila ada), tanggal, status, dan riwayat.
- Hasil AI dan nilai final ditampilkan terpisah dan berlabel jelas.
- Probabilitas semua kelas dapat dilihat (mis. di panel "Detail AI").

### US-12 — Melihat alasan "Perlu Review" (M, Fase 4/9)
Sebagai admin, saya ingin tahu mengapa tiket ditandai perlu review agar saya memeriksa hal yang tepat.

- Badge "Perlu Review" disertai alasan: confidence < 0.70, AI tidak tersedia, atau pola rawan.
- Confidence ditampilkan sebagai bar dengan angka.
- Bila pola rawan, frasa pemicu ditandai.

### US-13 — Mengoreksi kategori/prioritas (M, Fase 4/9)
Sebagai admin, saya ingin mengoreksi hasil AI agar nilai final sesuai penilaian manusia.

- Form koreksi kategori (6 pilihan) dan prioritas (3 pilihan).
- Nilai AI asli tetap tersimpan dan ditampilkan.
- Koreksi menghasilkan catatan audit + data `Correction`.
- Setelah koreksi, `isReviewed=true`.

### US-14 — Mengubah status dan menulis catatan (M, Fase 4)
Sebagai admin, saya ingin memproses tiket sampai selesai atau menolaknya agar status pekerjaan akurat.

- Transisi mengikuti `docs/requirements/status_tiket.md`.
- `SELESAI`/`DITOLAK` mewajibkan catatan.
- Waktu transisi tercatat; tiket DITOLAK tidak masuk rata-rata penyelesaian.
- Catatan status terakhir menjadi catatan publik yang terlihat warga.

### US-15 — Melihat riwayat perubahan (S, Fase 4)
Sebagai admin, saya ingin melihat siapa mengubah apa dan kapan agar dapat menelusuri kesalahan.

- Riwayat menampilkan aktor, aksi, nilai lama → baru, dan waktu.
- Riwayat tidak dapat diedit dari UI.

---

## Epik 5 — Memantau kualitas dan membuat laporan

### US-16 — Memantau distribusi tiket (M, Fase 3)
Sebagai admin, saya ingin melihat distribusi kategori/prioritas dan tren harian agar tahu beban kerja dan area bermasalah.

- Grafik kategori, prioritas, dan tren harian.
- Rentang tanggal dapat diubah.
- Keadaan kosong ditampilkan dengan pesan, bukan grafik rusak.

### US-17 — Mengetahui tiket prioritas tinggi (M, Fase 3)
Sebagai admin, saya ingin melihat tiket HIGH terbaru agar tidak ada yang terlewat.

- Daftar maksimum 5–10 tiket HIGH terbaru.
- Setiap baris menautkan ke detail.
- Prioritas yang masih saran AI diberi label "Saran AI".

### US-18 — Menyusun laporan periodik (M, Fase 6)
Sebagai admin, saya ingin membuat laporan per rentang tanggal agar dapat mengevaluasi layanan.

- Volume per kategori/prioritas/moda, waktu penyelesaian, jumlah koreksi.
- Angka memakai nilai final.
- Filter tanggal memengaruhi tabel dan ekspor.

### US-19 — Mengekspor dan mencetak laporan (S, Fase 6)
Sebagai admin, saya ingin mengekspor CSV dan mencetak laporan agar dapat dibagikan ke pihak lain.

- CSV mengikuti filter aktif dan header berbahasa Indonesia.
- Tampilan cetak menyembunyikan navigasi dan tombol.
- Nama berkas memuat rentang tanggal.

### US-20 — Menilai kualitas AI di produksi (S, Fase 6)
Sebagai admin, saya ingin melihat jumlah koreksi agar tahu seberapa sering AI salah.

- Menampilkan jumlah koreksi kategori, prioritas, dan keduanya.
- Persentase dihitung terhadap tiket yang sudah direview.
- Ada catatan bahwa ini proxy, bukan pengukuran F1.

### US-21 — Melihat evaluasi model Tahap 4 (M, Fase 6)
Sebagai admin, saya ingin melihat perbandingan model agar keputusan pemilihan model dapat dipertanggungjawabkan.

- Tabel 9 baris dari CSV, angka 4 desimal.
- Grafik perbandingan per eksperimen.
- Catatan Skenario A sintetis vs B realistis terlihat jelas.

---

## Epik 6 — Administrasi dan tata kelola

### US-22 — Mengatur ambang confidence (S, Fase 4/6)
Sebagai admin, saya ingin mengubah ambang review agar sesuai kebijakan tim.

- Input 0–1 dengan validasi; nilai default 0.70.
- Perubahan berlaku untuk tiket berikutnya dan tercatat di audit log.
- Ambang aktif terlihat di halaman detail/tinjauan.

### US-23 — Mengelola akun admin (C, Fase 7+)
Sebagai admin, saya ingin menambah atau menonaktifkan akun admin agar akses terkendali.

- Form email + nama; password awal harus diganti (bila diimplementasikan).
- Tidak ada registrasi publik dan tidak ada akun warga.

### US-24 — Menjaga data tetap fiktif (M, Fase 7)
Sebagai pengelola, saya ingin data demo sepenuhnya fiktif agar tidak melanggar privasi.

- Seed memakai nama/nomor fiktif.
- README menyatakan data demo tidak nyata.
- Tidak ada impor data pribadi.

### US-25 — Tetap bekerja saat AI mati (M, Fase 9)
Sebagai admin, saya ingin tetap bisa membuat dan menangani tiket saat layanan AI mati agar pekerjaan tidak terhenti.

- Form tiket tetap dapat disimpan tanpa AI.
- Kategori/prioritas kosong ditandai "manual".
- Ada tombol "Coba lagi" dan petunjuk menghubungi admin.

### US-26 — Menjalankan sistem dengan mudah (M, Fase 10)
Sebagai pengembang, saya ingin menjalankan web dan service AI dengan dua perintah agar demo tidak memakan waktu.

- `npm run dev:all` menjalankan keduanya.
- README memuat langkah instalasi, `.env`, dan cara menaruh model.
- Pesan galat yang jelas bila model tidak ditemukan (jatuh ke mock).

---

## Prioritisasi rilis demo

| Rilis | Cerita |
|---|---|
| **Demo inti** | US-01, 02, 03, 04, 05, 07, 08, 09, 11, 12, 13, 14, 16, 17, 18, 21, 25, 26, US-W1, US-W2, US-W3 |
| **Penyempurnaan** | US-06, 10, 15, 19, 20, 22, 24, US-W4 |
| **Opsional** | US-23 |
