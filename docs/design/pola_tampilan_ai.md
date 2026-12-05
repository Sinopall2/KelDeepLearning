# Pola Tampilan Hasil AI

Aturan ini wajib dipakai di **semua** tempat hasil AI muncul: halaman Analisis, detail tiket,
form buat tiket, dashboard, dan laporan. Tujuannya: hasil AI tidak boleh tampak lebih pasti
daripada kenyataannya, dan petugas selalu punya kendali.

Rujukan: `docs/architecture/keputusan_teknis.md`, `docs/requirements/status_tiket.md`,
`docs/evaluation/`.

---

## 1. Prinsip

1. **Kategori = default, bukan keputusan akhir.** Petugas dapat mengoreksi; nilai AI asli
   disimpan untuk audit dan pelatihan ulang.
2. **Prioritas = saran AI.** Tidak pernah otomatis final. Selalu ada label "Saran AI" sampai
   petugas menetapkan nilai final.
3. **Confidence bukan kebenaran.** Confidence tinggi tidak menjamin prediksi benar
   (pola kesalahan model terdokumentasi). Jangan memakai kata "akurat" atau "pasti".
4. **Mode demo terlihat.** Hasil mock wajib ditandai; tidak boleh menyamar sebagai model asli.
5. **AI mati bukan jalan buntu.** Tiket tetap bisa dibuat; UI menawarkan input manual.
6. **Angka performa hanya di panel evaluasi.** Halaman operasional memakai bahasa kualitatif
   dan tautan ke `/laporan#evaluasi-model`.

---

## 2. Badge kategori

```
[FASILITAS]  [INFORMASI LAYANAN]  [KEAMANAN]
[KENYAMANAN] [KETEPATAN WAKTU]    [PELAYANAN PETUGAS]
```

| Aspek | Ketentuan |
|---|---|
| Warna | Token `category-*` (lihat `design_tokens.md`) |
| Ikon | Opsional; bila dipakai harus konsisten per kategori |
| Teks | Nama kategori dengan spasi; bukan enum mentah |
| Null | Badge abu-abu "Belum diklasifikasi" |
| Sumber manual | Tambahkan ikon pensil + teks "manual" |
| Ukuran | `sm` di tabel, `md` di detail/analisis |

Jangan memakai warna kategori untuk elemen non-kategori (mis. tombol "Hapus").

---

## 3. Badge prioritas + label "Saran AI"

```
[HIGH]  [Saran AI]        ← belum direview
[MEDIUM]                  ← sudah final oleh petugas
[LOW]  [manual]           ← diisi manual karena AI mati
```

| Aspek | Ketentuan |
|---|---|
| Label "Saran AI" | Chip netral (bukan warna prioritas), ukuran caption |
| Kapan tampil | `prioritasAi != null && isReviewed == false` |
| Tooltip | "Prioritas dari AI hanya saran. Petugas menetapkan prioritas final." |
| Warna | HIGH/MEDIUM/LOW memakai token prioritas; tidak berkedip/animasi |
| Null | "Belum ditentukan" |
| Setelah review | Chip "Saran AI" hilang; tampilkan nilai final |

Prioritas **tidak** memakai ambang review otomatis. Semua nilai AI adalah saran, termasuk
yang confidence-nya tinggi.

---

## 4. Bar confidence

```
Kategori   ███████████████░░░  0,91  Tinggi
Prioritas  █████████░░░░░░░░░  0,55  Sedang
```

| Rentang | Label | Warna | Pesan |
|---|---|---|---|
| `< 0,70` | Rendah | `feedback-danger` | "Perlu review" |
| `0,70 – 0,84` | Sedang | `feedback-warning` | "Pertimbangkan review" |
| `≥ 0,85` | Tinggi | `feedback-success` | "Tetap periksa konteks" |

Ketentuan:

- Angka selalu ditampilkan (dua desimal, koma): `0,91` — bukan hanya bar.
- `role="meter"` + `aria-valuetext="Confidence 91 persen"`.
- Warna hanya penanda rentang; sediakan teks "Rendah/Sedang/Tinggi".
- Jangan menampilkan "99% yakin" atau membulatkan ke 100%.
- Confidence prioritas ditampilkan, tetapi tidak mengubah status tiket.

---

## 5. Aturan "Perlu Review"

Tiket ditandai `isReviewed=false` dan badge **"Perlu Review"** bila salah satu:

| Pemicu | Alasan yang ditampilkan | Warna |
|---|---|---|
| Confidence kategori < ambang (default 0,70) | "Confidence kategori 0,62 — di bawah ambang 0,70." | Amber |
| AI tidak tersedia saat tiket dibuat | "Klasifikasi manual: layanan AI tidak tersedia." | Amber |
| `is_mock = true` | "Hasil MODE DEMO — bukan model IndoBERT." | Amber + banner |
| Pola rawan (opsional) | "Pola rawan: 'bagasi rusak'." | Amber |
| Confidence tinggi + tidak ada pemicu | Tidak ada badge; tetap review rutin | — |

Catatan:

- Badge "Perlu Review" hanya untuk status `BARU`. Setelah masuk `DIPROSES`, status lebih penting.
- Review **tidak** otomatis berubah menjadi `isReviewed=true` hanya karena waktu berlalu.
- Persetujuan tanpa koreksi tetap mencatat `TicketEvent` ("menyetujui hasil AI").
- Ambang aktif ditampilkan di callout agar petugas tahu dasar penandaan.

Contoh callout:

```
┌──────────────────────────────────────────────────────────────┐
│ ⚠ Perlu review                                               │
│ Confidence kategori 0,62 — di bawah ambang 0,70.             │
│ Periksa teks dan tentukan kategori final.                    │
│ [Koreksi sekarang]                                           │
└──────────────────────────────────────────────────────────────┘
```

---

## 6. Pola rawan (hint, bukan keputusan)

Model kategori IndoBERT (Skenario B) memiliki pola kesalahan yang terdokumentasi:
"bagasi rusak", "proses boarding lambat", dan "penolakan penumpang" (lihat
`docs/evaluation/errors/errors_B_kategori_IndoBERT.csv`).

Aturan tampilan:

- Bila teks mengandung frasa tersebut, tandai frasa pada teks keluhan (latar kuning lembut)
  dan tampilkan catatan: **"Pola ini sering salah diklasifikasi. Periksa kategori."**
- Hint muncul meskipun confidence ≥ 0,70.
- Hint **tidak** mengubah label, tidak menurunkan confidence, tidak memaksa status.
- Dapat dimatikan admin lewat `Setting` (`riskPatternHint`).
- Jangan menampilkan angka baru (mis. "39 kasus") di UI operasional; angka hanya di panel evaluasi.

---

## 7. Probabilitas semua kelas

```
Probabilitas kategori
KEAMANAN         0,91  ████████████████████  ← prediksi
KETEPATAN_WAKTU  0,04  █
PELAYANAN_PETUGAS 0,02 █
FASILITAS        0,01
INFORMASI_LAYANAN 0,01
KENYAMANAN       0,01
```

- Urut menurun; baris tertinggi bertanda "prediksi" (bukan "benar").
- Kategori: 6 baris; prioritas: 3 baris.
- Dapat dilipat dengan `<details>` agar tidak mendominasi halaman.
- Nilai < 0,005 → "< 0,01"; tetap tampil agar transparan.
- Jangan menyembunyikan kelas yang probabilitasnya rendah.

---

## 8. Provenance (asal hasil)

Setiap panel hasil AI minimal menampilkan:

| Informasi | Contoh | Catatan |
|---|---|---|
| Versi model | `indobert_B_kategori` + `indobert_A_prioritas` | Mono, caption |
| Waktu inferensi | `1,8 dtk` | Dari `latency_ms`; bukan angka tabel evaluasi |
| Mode | `model asli` / `MODE DEMO` | Wajib |
| Waktu prediksi | `05 Des 2026 08:12` | Zona WIB |
| Status review | `Belum direview` / `Sudah direview` | Terkait `isReviewed` |

Jangan menampilkan angka inferensi dari `tabel_perbandingan_model.csv` sebagai latensi sistem;
angka itu hanya di panel evaluasi dengan keterangan sumber.

---

## 9. Nilai AI vs nilai final

Di detail tiket, tampilkan berdampingan:

```
┌─────────────────────────┐   ┌─────────────────────────┐
│ Hasil AI (asli)         │   │ Nilai final (dipakai)   │
│ Kategori: KEAMANAN      │   │ Kategori: KETEPATAN...  │
│ Prioritas: HIGH         │   │ Prioritas: MEDIUM       │
│ Confidence: 0,91 / 0,55 │   │ Oleh: Rina · 08:20      │
│ [Saran AI]              │   │ [Sudah direview]        │
└─────────────────────────┘   └─────────────────────────┘
```

- Panel AI tidak pernah diedit; hanya dibaca.
- Form koreksi mengubah nilai final dan `isReviewed`.
- Saat tiket dibuat, nilai final diisi dari AI sebagai **nilai sementara** dan diberi label
  "Sementara · Saran AI" sampai petugas menyetujui/mengoreksi. Bila AI gagal, panel final
  menampilkan "Belum ditentukan (manual)".
- Setelah review, label "Sementara · Saran AI" hilang dan diganti "Sudah direview · <nama petugas>".
- Semua perubahan masuk `TicketEvent`; kategori/prioritas yang dikoreksi masuk `Correction`.

---

## 10. State fallback

| State | Tampilan | Aksi |
|---|---|---|
| AI online | Panel normal + `{AI aktif}` | — |
| AI offline | Banner merah "Layanan AI tidak tersedia…" + panel kosong | "Coba lagi", isi manual |
| Timeout | Banner + pesan "Analisis melebihi waktu" | "Coba lagi" |
| Mock | Banner amber **MODE DEMO** + panel dengan label mock | Jangan dipakai menilai model |
| Model gagal dimuat saat start | Sama seperti mock, `is_mock=true` | Dokumentasi + hubungi admin |
| Hasil kosong/invalid | "AI tidak mengembalikan hasil yang valid" | Coba lagi / manual |

Banner tidak boleh menutupi tombol simpan tiket.

---

## 11. Copywriting

Gunakan:

- "Saran AI", "perlu diperiksa", "nilai final", "confidence", "belum direview".
- "Model sering tertukar antara LOW dan MEDIUM."
- "Angka lengkap ada di Evaluasi Model."

Hindari:

- "Akurat", "pasti benar", "AI menentukan", "otomatis final".
- "Keyakinan 99%", "tingkat akurasi" di halaman operasional.
- Menyebut skor 1,0 Skenario A tanpa catatan "data sintetis".
- Menyalahkan pengguna ("input Anda salah") tanpa bantuan perbaikan.

Teks catatan keterbatasan (halaman Analisis):

> Hasil AI adalah saran, bukan keputusan akhir. Prioritas dari model sering tertukar antara
> LOW dan MEDIUM, sehingga petugas menetapkan prioritas final. Angka evaluasi lengkap tersedia
> di halaman Laporan → Evaluasi Model; skor 1,0 pada Skenario A berasal dari data sintetis dan
> bukan ukuran kemampuan pada keluhan nyata.

---

## 12. Contoh tata letak panel

### Halaman Analisis

```
+-------------------------------------------+  +-----------------------------+
| (Teks keluhan.........................)    |  | Hasil Analisis              |
| [Analisis]                                 |  | [KEAMANAN]                  |
|                                            |  | Kategori  0,91  ███████████ |
| Contoh: [Bagasi rusak] [Keterlambatan]     |  | [HIGH] [Saran AI]  0,55     |
|                                            |  | Prioritas ██████░░░░░░      |
|                                            |  | ▸ Probabilitas (6 kelas)    |
|                                            |  | Model · 1,8 dtk · WIB       |
|                                            |  | [Buat tiket dari ini]       |
+-------------------------------------------+  +-----------------------------+
```

### Detail tiket

```
+---------------------------------------------------------------+
| [BARU] [Perlu Review]                                         |
| [KEAMANAN]  [HIGH · Saran AI]                                 |
| Confidence kategori 0,62 (rendah)  ████████░░░░░              |
| ⚠ Di bawah ambang 0,70 — periksa kembali.                     |
| ▸ Lihat probabilitas semua kelas                              |
| [Koreksi kategori/prioritas]                                  |
+---------------------------------------------------------------+
```

---

## 13. Checklist penerimaan (Fase 10)

- [ ] Prioritas selalu berlabel "Saran AI" sebelum review.
- [ ] Badge "Perlu Review" muncul untuk confidence < ambang, AI mati, mock, dan pola rawan.
- [ ] Bar confidence menampilkan angka + label teks.
- [ ] Tidak ada kata "akurat/pasti" pada hasil AI.
- [ ] Mode mock selalu terlihat (banner + label).
- [ ] AI offline tidak memblokir pembuatan tiket.
- [ ] Nilai AI asli tetap terlihat setelah koreksi.
- [ ] Angka performa hanya muncul di panel evaluasi dengan catatan sintetis.
- [ ] Semua status/prioritas dapat dipahami tanpa melihat warna.
