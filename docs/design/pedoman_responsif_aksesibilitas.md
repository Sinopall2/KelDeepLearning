# Pedoman Responsif & Aksesibilitas

Target: dapat dipakai nyaman di desktop petugas dan ponsel, serta memenuhi **WCAG 2.1 AA**
untuk elemen inti. Dokumen ini melengkapi `docs/requirements/kebutuhan_fungsional_nonfungsional.md`
(NFR-06, NFR-07) dan `docs/design/design_tokens.md`.

---

## 1. Breakpoint dan perilaku

| Breakpoint | Lebar | Navigasi | Grid konten | Tabel |
|---|---|---|---|---|
| Base (mobile) | 360–639 px | Drawer + topbar | 1 kolom | Kartu bertumpuk |
| `sm` | 640–767 px | Drawer | 2 kolom untuk kartu statistik | Kartu |
| `md` | 768–1023 px | Drawer | 2 kolom | Tabel ringkas / scroll wrapper |
| `lg` | 1024–1279 px | Sidebar tetap | 2–3 kolom | Tabel penuh |
| `xl` | ≥ 1280 px | Sidebar tetap | 2 kolom chart + panel | Tabel penuh |

Aturan:

- Mobile-first; jangan mengandalkan hover untuk fungsi penting.
- Konten utama maksimum 1280 px, rata tengah; padding tepi minimal 16 px.
- Tidak ada scroll horizontal pada level halaman. Tabel lebar dibungkus
  `overflow-x-auto` dengan `tabindex="0"` dan `aria-label`.
- Target sentuh minimal 44×44 px; jarak antar-target minimal 8 px.
- Teks tidak boleh < 12 px untuk informasi penting; form input minimal 16 px di iOS
  (mencegah zoom otomatis) atau `font-size: 16px`.
- Orientasi landscape didukung; tidak mengunci orientasi.

---

## 2. Pola per komponen

### Navigasi

- Drawer mobile: overlay + panel 280 px; fokus masuk ke panel; `Esc` menutup;
  mengembalikan fokus ke tombol `≡`.
- Item aktif memakai `aria-current="page"`.
- Topbar tidak menutupi konten (sticky dengan offset yang dihitung).

### Tabel tiket

- Desktop: tabel semantik `<table>` dengan `<caption class="sr-only">`.
- Mobile: ubah menjadi daftar kartu; setiap kartu menampilkan label eksplisit
  ("Kategori: KEAMANAN"), bukan hanya posisi kolom.
- Kolom dapat diurutkan memakai tombol di header dengan `aria-sort`.
- Baris tidak boleh berupa `div` yang dapat diklik; gunakan tautan pada kode tiket.

### Form

- Satu kolom di mobile; dua kolom hanya untuk pasangan pendek (mis. tanggal mulai/selesai).
- Label di atas kontrol, tidak pernah placeholder sebagai satu-satunya label.
- Tombol utama full-width di mobile, rata kanan di desktop.
- Pesan error ringkas di atas form + inline; fokus otomatis ke field bermasalah pertama.
- Jangan memakai `disabled` untuk tombol yang alasannya tidak jelas; jelaskan di tooltip/teks.

### Modal

- Lebar maksimum 560 px; tinggi maksimum 90vh; isi dapat di-scroll.
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`; fokus terkunci.
- Aksi destruktif: fokus awal "Batal"; tombol destruktif berlabel jelas ("Tolak tiket").

### Grafik

- Setiap chart memiliki judul, ringkasan teks, dan tabel data alternatif di `<details>`.
- Jangan menyampaikan informasi hanya lewat warna seri; gunakan pola/legenda berlabel.
- Tooltip dapat diakses keyboard (fokus pada titik/bar) bila memungkinkan; minimal sediakan tabel.
- Chart kosong menampilkan pesan, bukan sumbu kosong yang membingungkan.

### Panel hasil AI

- `aria-live="polite"` untuk hasil analisis baru; jangan `assertive` agar tidak mengganggu.
- Bar confidence memakai `role="meter"`.
- Badge "Saran AI"/"Perlu Review" adalah teks, bukan ikon tanpa label.

---

## 3. Kontras dan warna

- Teks normal ≥ 4,5:1; teks besar (≥ 18,66 px bold atau ≥ 24 px) ≥ 3:1.
- Semua pasangan badge pada `design_tokens.md` sudah ≥ 4,5:1.
- Jangan memakai warna sebagai satu-satunya pembeda status. Selalu ada teks/ikon.
- Fokus ring: 2 px `brand-700` + offset 2 px putih; kontras terhadap latar terang dan gelap.
- Placeholder tidak boleh menjadi satu-satunya petunjuk; kontras placeholder minimal 4,5:1.

---

## 4. Keyboard dan fokus

| Aksi | Tombol |
|---|---|
| Skip ke konten | `Tab` pertama |
| Tutup modal/drawer | `Esc` |
| Navigasi menu | `Tab` / `Shift+Tab`; panah bila memakai menu ARIA |
| Submit form | `Enter` (textarea: `Ctrl+Enter` untuk simpan, bila diterapkan) |
| Fokus pencarian | `/` (opsional, tidak boleh mengganggu input) |

- Urutan fokus mengikuti urutan visual.
- Jangan memindahkan fokus tanpa alasan; setelah modal ditutup, kembalikan ke pemicu.
- Fokus tidak boleh terjebak di elemen tersembunyi.
- `outline: none` hanya boleh bila diganti `shadow-focus` yang terlihat.

---

## 5. Pembaca layar dan teks alternatif

- Satu `<h1>` per halaman; heading berurutan.
- Ikon dekoratif: `aria-hidden="true"`; ikon fungsional: `aria-label`.
- Tombol ikon (mis. tutup) wajib punya label.
- Tabel: header `<th scope="col">`; angka ringkasan memakai `<dl>` atau teks jelas.
- Status dinamis (hasil AI, jumlah filter, toast) diumumkan lewat `aria-live`.
- Gambar confusion matrix (jika ditampilkan) memiliki `alt` deskriptif dan tautan ke data.
- Teks tautan bermakna ("Lihat detail TKT-…"), bukan "klik di sini".

---

## 6. Gerak dan waktu

- Hormati `prefers-reduced-motion: reduce`: matikan shimmer/fade/transisi non-esensial.
- Tidak ada konten berkedip > 3 kali/detik.
- Toast otomatis hilang setelah 4–6 detik, tetapi pesan error penting tetap sampai ditutup.
- Loading AI dapat memakan waktu; sediakan teks status dan opsi membatalkan navigasi
  (bukan membatalkan request yang sudah berjalan tanpa dukungan server).

---

## 7. Cetak (laporan)

- `@media print`: sembunyikan sidebar, topbar, tombol, filter; latar putih; teks hitam.
- Tampilkan header: judul laporan, periode, waktu cetak, pembuat.
- Chart boleh disederhanakan; tabel tetap terbaca.
- Hindari pemotongan baris tabel: `break-inside: avoid`.
- Tautan ditampilkan sebagai teks biasa (bukan URL panjang) kecuali relevan.

---

## 8. Pengujian aksesibilitas

Minimal sebelum demo:

1. **Keyboard only**: login → dashboard → buat tiket → koreksi → selesai.
2. **Zoom 200%**: tidak ada konten terpotong; layout tetap dapat dipakai.
3. **Screen reader** (NVDA/VoiceOver): label form, badge, dan hasil AI terbaca bermakna.
4. **Kontras**: audit dengan axe DevTools atau Lighthouse; tidak ada pelanggaran serius.
5. **Mobile 360 px**: tidak ada scroll horizontal; target sentuh cukup.
6. **Reduced motion**: tidak ada animasi mengganggu.
7. **Form error**: pesan terbaca dan fokus pindah ke field bermasalah.

Alat bantu: axe DevTools, Lighthouse, tab-order manual, dan pemeriksaan kontras
(mis. WebAIM Contrast Checker).

---

## 9. Checklist cepat per halaman

| Halaman | Fokus aksesibilitas |
|---|---|
| Login | Label, autocomplete, error generik, fokus ke error |
| Dashboard | Heading, ringkasan chart, `aria-live` saat filter berubah |
| Daftar tiket | Tabel semantik/kartu berlabel, `aria-sort`, filter drawer fokus |
| Detail tiket | Panel AI terbaca, meter confidence, timeline `<time>`, modal koreksi |
| Analisis | `aria-live` hasil, teks catatan keterbatasan terbaca |
| Laporan | Tabel alternatif chart, cetak, tombol ekspor berlabel |
| Pengaturan | Validasi ambang, konfirmasi perubahan, audit |

---

## 10. Kriteria selesai

- [ ] Semua halaman dapat diselesaikan dengan keyboard.
- [ ] Tidak ada pelanggaran kontras AA pada teks/badge.
- [ ] Semua form memiliki label dan pesan error terhubung.
- [ ] Status/prioritas terbaca tanpa warna.
- [ ] Layout 360 px, 768 px, 1280 px tanpa scroll horizontal.
- [ ] `prefers-reduced-motion` dihormati.
- [ ] Laporan dapat dicetak tanpa navigasi.
