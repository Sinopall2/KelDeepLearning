---
name: "laporIN! Civic Transit Design System"
description: "Sistem desain terang berbasis biru muda udara dan kuning cerah lembut untuk portal laporan keluhan transportasi publik dan dashboard operasional laporIN!."
---

## Overview

**laporIN!** adalah platform pelaporan keluhan transportasi publik (KRL, bus kota, angkot, dan fasilitas halte/stasiun) yang menghubungkan warga dengan tim operasional posko. Sistem desain ini memadukan ketenangan layanan publik dengan kecepatan respons ruang kontrol: latar biru muda sejuk (`#F4FAFF`) memberi ruang bernapas pada data padat, sementara aksen kuning cerah lembut (`#FCDF46`) menyorot aksi utama, status aktif, dan indikator prioritas tanpa kesan agresif.

Gaya visual mengutamakan hirarki tipografi tegas, kartu tonal berlapis dengan sudut membulat ramah, dan gerak mikro yang presisi (GSAP, Motion, dan Lenis). Tidak ada dekorasi berlebihan, tidak ada gradasi ungu-biru, dan setiap warna status selalu dipasangkan dengan ikon atau label teks.

## Colors

Palet menggunakan biru langit lembut sebagai kanvas dasar (`surface`), putih bersih untuk kartu utama (`surface-container-lowest`), biru laut dalam (`primary`) untuk teks interaktif dan tombol utama, serta kuning cerah lembut (`secondary-container` & `sunbeam-soft`) sebagai sorotan khas **laporIN!**.

- **Primary:** Biru laut fungsional untuk CTA utama, tautan aktif, dan penanda navigasi.
- **Secondary / Kuning Cerah Soft:** Kuning lembut (`#FCDF46` dan `#FFF1B9`) untuk lencana sorotan, tombol sekunder hangat, dan aksen visual merek.
- **Status:** Hijau (`success`), kuning-amber (`warning`), dan merah (`error`) digunakan khusus untuk status tiket (`Selesai`, `Diproses`, `High`).

```yaml
colors:
  sunbeam-soft: "#FFF1B9"
  on-sunbeam-soft: "#393000"
  sky-tint: "#E7F2FF"
  on-sky-tint: "#003352"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#00507D"
    on-primary: "#FFFFFF"
    primary-container: "#0369A1"
    on-primary-container: "#FFFFFF"
    secondary: "#6D5E00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FCDF46"
    on-secondary-container: "#393000"
    tertiary: "#733F00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBBE"
    on-tertiary-container: "#4C2700"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F4FAFF"
    on-background: "#161C20"
    surface: "#F4FAFF"
    surface-dim: "#D5DBE0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EEF4F9"
    surface-container: "#E7F2FF"
    surface-container-high: "#DCE8F5"
    surface-container-highest: "#D1E0EE"
    on-surface: "#161C20"
    surface-variant: "#DCE3ED"
    on-surface-variant: "#40474F"
    outline: "#707881"
    outline-variant: "#C0C7D1"
    inverse-surface: "#161C20"
    inverse-on-surface: "#EBF1F6"
    inverse-primary: "#94CCFF"
  dark:
    primary: "#94CCFF"
    on-primary: "#003352"
    primary-container: "#0369A1"
    on-primary-container: "#CBE4FF"
    secondary: "#E2C62D"
    on-secondary: "#393000"
    secondary-container: "#524600"
    on-secondary-container: "#FFF1B9"
    tertiary: "#FFB878"
    on-tertiary: "#4C2700"
    tertiary-container: "#6C3A00"
    on-tertiary-container: "#FFDBBE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0E1418"
    on-background: "#DDE3E8"
    surface: "#0E1418"
    surface-dim: "#0E1418"
    surface-bright: "#343A3E"
    surface-container-lowest: "#090F12"
    surface-container-low: "#161C20"
    surface-container: "#1A2024"
    surface-container-high: "#242B2F"
    surface-container-highest: "#2F363A"
    on-surface: "#DDE3E8"
    surface-variant: "#40474F"
    on-surface-variant: "#C0C7D1"
    outline: "#8A919A"
    outline-variant: "#40474F"
    inverse-surface: "#DDE3E8"
    inverse-on-surface: "#2B3135"
    inverse-primary: "#006399"
```

## Typography

**Red Hat Display** memberikan karakter geometris yang tegas dan ramah untuk judul dan angka KPI, dipadukan dengan **Instrument Sans** untuk keterbacaan optimal pada formulir, tabel, dan deskripsi keluhan warga. **Spline Sans Mono** digunakan untuk ID tiket (`TKT-20261206-0022`) dan stempel waktu. Semua angka metrik menggunakan `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 54px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Tata letak menggunakan **Fixed-Max-Width Grid** (maksimal `1280px` pada portal warga dan fluida pada ruang kerja dashboard admin dengan sidebar `260px`) di atas skala spasi `4px` / `8px`. Jarak antar-komponen menggunakan `gap` pada CSS Grid atau Flex, bukan margin antar-saudara.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Kedalaman dibangun melalui **Tonal Layers** (`surface` `#F4FAFF` -> `surface-container` `#E7F2FF` -> `surface-container-lowest` `#FFFFFF`) dengan garis tepi tipis `1px` beropasitas rendah (`outline-variant`) dan bayangan sangat halus berwarna biru-abu lembut hanya pada kartu fokus atau elemen mengambang. Hindari bayangan hitam pekat atau efek kaca buram (`backdrop-blur`).

## Shapes

Sudut membulat yang konsisten mencerminkan keramahan layanan warga sekaligus kerapian sistem tiket: kartu utama menggunakan `lg` (`16px`), tombol dan input menggunakan `md` (`12px`), dan lencana status menggunakan `full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Sistem gerak menggunakan **Lenis** untuk guliran halus (*smooth scroll*), **GSAP** untuk animasi masuk bertahap (*staggered reveal*) dan penghitung angka KPI, serta **Motion** untuk interaksi mikro pada tombol, tab, dan kartu. Selalu hormati `prefers-reduced-motion` dan hanya animasikan `transform` serta `opacity`.

```yaml
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 380ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Nada suara:** Lugas, empatik, dan sigap—bahasa Indonesia sehari-hari yang jelas tanpa jargon birokrasi kaku atau kata buzzword pemasaran.
- **Kapitalisasi:** *Sentence case* untuk judul halaman, label formulir, dan tombol aksi.
- **Label aksi:** Gunakan kata kerja spesifik (`Kirim laporan`, `Lacak tiket`, `Tinjau antrean`, `Buat tiket baru`), bukan `Submit` atau `OK`.
- **Format angka & waktu:** Gunakan `tabular-nums` untuk seluruh hitungan tiket dan metrik waktu (`11 jam 8 menit`, `06 Des, 15:14 WIB`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
