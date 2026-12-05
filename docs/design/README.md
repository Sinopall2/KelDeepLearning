# Desain — Fase 2

Dokumen desain antarmuka untuk aplikasi manajemen tiket. Semua keputusan mengacu pada
`docs/architecture/keputusan_teknis.md` dan temuan `docs/evaluation/`.

| Berkas | Isi |
|---|---|
| `wireframe.md` | Wireframe ASCII seluruh halaman + perilaku state dan responsif |
| `design_tokens.md` | Warna, tipografi, spasi, radius, bayangan, breakpoint, kontras |
| `komponen_ui.md` | Spesifikasi komponen, props, state, dan checklist aksesibilitas |
| `pola_tampilan_ai.md` | Aturan badge kategori/prioritas, "Saran AI", confidence, review, mock |
| `pedoman_responsif_aksesibilitas.md` | Breakpoint, keyboard, screen reader, cetak, pengujian |
| `preview_komponen.html` | Pratinjau statis komponen (buka di browser) |

Implementasi token: `web/tailwind.config.ts` (dibuat Fase 2, disambungkan pada Fase 3).

## Cara melihat pratinjau

Buka `docs/design/preview_komponen.html` langsung di browser. Tidak memerlukan server
atau build. Pratinjau ini hanya referensi visual, bukan aplikasi.

## Prinsip yang tidak boleh dilanggar

1. Prioritas AI selalu berlabel **"Saran AI"** sampai petugas menetapkan nilai final.
2. Badge **"Perlu Review"** muncul untuk confidence < 0,70, AI mati, mock, dan pola rawan.
3. Status/prioritas tidak dibedakan hanya dengan warna.
4. Hasil mock selalu menampilkan **MODE DEMO**.
5. Angka performa hanya di panel Evaluasi Model; skor 1,0 Skenario A = data sintetis.
6. Kontras teks minimal 4,5:1; target sentuh ≥ 44 px; UI berbahasa Indonesia.
