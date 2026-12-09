# Design Tokens

Token visual untuk seluruh aplikasi. Nilai di sini diterjemahkan ke
`web/tailwind.config.ts` (dibuat pada Fase 2) dan dipakai konsisten di Fase 3–10.

Prinsip:

- Bahasa UI Indonesia; nada profesional, tenang, tidak alarmis.
- Status/prioritas **tidak boleh** dibedakan hanya dengan warna — selalu ada teks/ikon.
- Kontras minimum WCAG 2.1 AA: 4,5:1 untuk teks normal, 3:1 untuk teks besar/ikon.
- Angka confidence/statistik memakai `font-variant-numeric: tabular-nums`.
- Skor AI tidak diberi warna "benar/salah"; warna hanya menandai tingkat confidence.

---

## 1. Palet warna

### Netral & merek

| Token | Hex | Tailwind | Pemakaian |
|---|---|---|---|
| `canvas` | `#F8FAFC` | `bg-canvas` | Latar halaman |
| `surface` | `#FFFFFF` | `bg-surface` | Kartu, panel, modal |
| `surface-muted` | `#F1F5F9` | `bg-surface-muted` | Latar tabel header, area redup |
| `line` | `#E2E8F0` | `border-line` | Garis, pemisah, border input |
| `ink` | `#0F172A` | `text-ink` | Teks utama (17,06:1 di canvas) |
| `ink-muted` | `#475569` | `text-ink-muted` | Teks sekunder (7,58:1 di putih) |
| `ink-subtle` | `#64748B` | `text-ink-subtle` | Caption, placeholder (min. 4,5:1 di putih) |
| `brand-50` | `#F0FDFA` | `bg-brand-50` | Latar lembut |
| `brand-100` | `#CCFBF1` | `bg-brand-100` | Sorotan ringan |
| `brand-500` | `#14B8A6` | `bg-brand-500` | Ikon/aksen non-teks |
| `brand-600` | `#0D9488` | `bg-brand-600` | Hover tombol utama |
| `brand-700` | `#0F766E` | `bg-brand-700` | Tombol utama, tautan (5,47:1 di putih) |
| `brand-800` | `#115E59` | `bg-brand-800` | Active/pressed |

### Warna kategori (6 kelas)

Setiap kategori memakai pasangan `fg` (teks) dan `soft` (latar). Semua pasangan
di bawah sudah dicek ≥ 4,5:1.

| Kategori | Teks (`fg`) | Latar (`soft`) | Kontras |
|---|---|---|---|
| `FASILITAS` | `#075985` | `#E0F2FE` | 6,59:1 |
| `INFORMASI_LAYANAN` | `#3730A3` | `#E0E7FF` | 8,06:1 |
| `KEAMANAN` | `#991B1B` | `#FEE2E2` | 6,80:1 |
| `KENYAMANAN` | `#065F46` | `#D1FAE5` | 6,78:1 |
| `KETEPATAN_WAKTU` | `#92400E` | `#FEF3C7` | 6,37:1 |
| `PELAYANAN_PETUGAS` | `#6B21A8` | `#F3E8FF` | 7,39:1 |

### Warna status tiket

| Status | Teks | Latar | Kontras |
|---|---|---|---|
| `BARU` | `#1D4ED8` | `#DBEAFE` | 5,49:1 |
| `DIPROSES` | `#4338CA` | `#E0E7FF` | 6,41:1 |
| `SELESAI` | `#047857` | `#D1FAE5` | 4,84:1 |
| `DITOLAK` | `#B91C1C` | `#FEE2E2` | 5,30:1 |
| `PERLU_REVIEW` (penanda) | `#92400E` | `#FEF3C7` | 6,37:1 |

### Warna prioritas (selalu "Saran AI" bila belum final)

| Prioritas | Teks | Latar | Kontras |
|---|---|---|---|
| `HIGH` | `#B91C1C` | `#FEE2E2` | 5,30:1 |
| `MEDIUM` | `#92400E` | `#FEF3C7` | 6,37:1 |
| `LOW` | `#334155` | `#E2E8F0` | 8,40:1 |

Catatan: warna prioritas **tidak** dipakai untuk menakut-nakuti atau menyiratkan kepastian.
Label prioritas selalu disertai chip kecil "Saran AI" sampai petugas menetapkan nilai final.

### Warna semantik

| Token | Teks | Latar | Pemakaian |
|---|---|---|---|
| `success` | `#047857` | `#D1FAE5` | AI aktif, tiket selesai, confidence tinggi |
| `warning` | `#92400E` | `#FEF3C7` | Perlu review, MODE DEMO, confidence sedang |
| `danger` | `#B91C1C` | `#FEE2E2` | Error, AI offline, confidence rendah |
| `info` | `#0369A1` | `#E0F2FE` | Informasi netral, tips |

### Ambang warna confidence

| Rentang | Label | Warna |
|---|---|---|
| `< 0,70` | Rendah | `danger` (`#B91C1C`) |
| `0,70 – 0,849…` | Sedang | `warning` (`#92400E`) |
| `≥ 0,85` | Tinggi | `success` (`#047857`) |

Warna bar **hanya** menunjukkan confidence, bukan kebenaran prediksi. Tampilkan selalu angka
(dua desimal, pemisah koma) di samping bar.

---

## 2. Tipografi

Font:

- **Sans**: `Plus Jakarta Sans` (Google Fonts via `next/font`), fallback:
  `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`.
- **Mono**: `JetBrains Mono`, fallback: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
  Dipakai untuk kode tiket, versi model, dan ID.

| Token | Ukuran / line-height | Weight | Pemakaian |
|---|---|---|---|
| `display` | 1,875rem / 2,25rem (30/36) | 700 | Judul login, angka besar |
| `h1` | 1,5rem / 2rem (24/32) | 600 | Judul halaman |
| `h2` | 1,25rem / 1,75rem (20/28) | 600 | Judul kartu/panel |
| `h3` | 1rem / 1,5rem (16/24) | 600 | Subjudul |
| `body` | 1rem / 1,6 (16/25,6) | 400 | Teks utama |
| `body-sm` | 0,875rem / 1,5 (14/21) | 400 | Tabel, deskripsi sekunder |
| `label` | 0,875rem / 1,25 (14/20) | 500 | Label form |
| `caption` | 0,75rem / 1rem (12/16) | 400 | Caption, metadata |
| `mono` | 0,8125rem / 1,25 (13/20) | 500 | Kode tiket, versi |

Aturan:

- Jangan memakai teks < 12 px untuk informasi penting.
- Maksimum lebar baris teks 72 karakter (`max-w-prose`) untuk kenyamanan baca.
- Angka statistik memakai `tabular-nums`; gunakan pemisah desimal koma di UI Indonesia.
- Tidak memakai huruf kapital semua untuk kalimat panjang; kapital hanya untuk kode/enum.

---

## 3. Spasi, layout, dan radius

Skala spasi berbasis 4 px: `0, 1=4, 2=8, 3=12, 4=16, 5=20, 6=24, 8=32, 10=40, 12=48, 16=64`.

| Token | Nilai | Pemakaian |
|---|---|---|
| `sidebar` | 16rem (256 px) | Lebar sidebar desktop |
| `topbar` | 4rem (64 px) | Tinggi topbar |
| `container` | 80rem (1280 px) | Lebar maksimum konten |
| `gutter` | 1rem mobile / 1,5rem tablet / 2rem desktop | Padding tepi |
| `card-pad` | 1rem mobile / 1,5rem desktop | Padding kartu |
| `stack` | 1rem / 1,5rem | Jarak antar-blok |
| `grid-gap` | 1rem / 1,5rem | Jarak grid |

Radius:

| Token | Nilai | Pemakaian |
|---|---|---|
| `sm` | 6 px | Badge kecil, input |
| `md` | 8 px | Tombol, input, kartu kecil |
| `lg` | 12 px | Kartu, panel |
| `xl` | 16 px | Modal, kartu besar |
| `full` | 9999 px | Chip, avatar, bar |

---

## 4. Elevasi dan border

| Token | Nilai | Pemakaian |
|---|---|---|
| `shadow-xs` | `0 1px 2px rgba(15,23,42,.06)` | Input, kartu datar |
| `shadow-sm` | `0 1px 3px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.06)` | Kartu |
| `shadow-md` | `0 4px 12px rgba(15,23,42,.10)` | Dropdown, popover |
| `shadow-lg` | `0 12px 32px rgba(15,23,42,.16)` | Modal |

- Border default: 1 px `line` (`#E2E8F0`).
- Jangan memakai bayangan berat; utamakan border + latar.
- Kartu interaktif: border berubah ke `brand-500` saat hover/focus.

---

## 5. Fokus, gerak, dan state

| Token | Nilai |
|---|---|
| `focus-ring` | `0 0 0 2px #FFFFFF, 0 0 0 4px #0F766E` (outline 2 px + offset 2 px) |
| `transition` | `150ms cubic-bezier(0.2, 0, 0, 1)` |
| `disabled` | opacity 50%, kursor `not-allowed`, atribut `disabled` |
| `hover` | permukaan naik satu tingkat (contoh `brand-600` → `brand-700`) |

State wajib untuk tombol/tautan: default, hover, active, focus-visible, disabled, loading.
Hormati `prefers-reduced-motion`: matikan animasi non-esensial.

---

## 6. Breakpoint

| Nama | Lebar | Perilaku utama |
|---|---|---|
| `sm` | 640 px | Kartu 2 kolom, form mulai melebar |
| `md` | 768 px | Tabel sederhana, filter inline |
| `lg` | 1024 px | Sidebar tetap, layout 2 kolom |
| `xl` | 1280 px | Konten maksimum, chart 2 kolom |
| `2xl` | 1536 px | Tidak ada perubahan layout (konten tetap 1280 px) |

Mobile-first; target minimum 360 px.

---

## 7. Ikon

- Ukuran: 16 px (inline), 20 px (tombol), 24 px (navigasi).
- Ikon **selalu** berpasangan dengan teks untuk status/prioritas.
- Gunakan satu set ikon (mis. Lucide) agar konsisten; jangan mencampur gaya.
- Ikon dekoratif: `aria-hidden="true"`; ikon fungsional: `aria-label`.

---

## 8. Peta token → Tailwind

Nama kelas yang dihasilkan `web/tailwind.config.ts`:

```
bg-canvas, bg-surface, bg-surface-muted, border-line
text-ink, text-ink-muted, text-ink-subtle
bg-brand-700, text-brand-700, hover:bg-brand-600
bg-category-fasilitas-soft, text-category-fasilitas
bg-status-baru-soft, text-status-baru
bg-priority-high-soft, text-priority-high
rounded-md, rounded-lg, shadow-sm
font-sans, font-mono
```

Komponen **tidak boleh** memakai hex langsung. Semua warna lewat token agar tema mudah diubah.

---

## 9. Catatan implementasi

- `web/tailwind.config.ts` dibuat di Fase 2 sebagai referensi; Fase 3 menyambungkannya ke
  PostCSS/`globals.css`. Bila scaffold Next.js memakai Tailwind v4 (konfigurasi CSS-first),
  token yang sama dipindahkan ke `@theme` tanpa mengubah nama/hex.
- Font dimuat dengan `next/font/google` agar tidak ada request ke Google dari browser.
- Dark mode tidak termasuk MVP; struktur token memungkinkan penambahan nanti.
- Cetak: gunakan `print:` untuk menyembunyikan navigasi, memaksa latar putih, dan
  menampilkan header laporan.
