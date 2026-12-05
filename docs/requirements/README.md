# Requirements — Fase 1

| Berkas | Isi |
|---|---|
| `kebutuhan_fungsional_nonfungsional.md` | 16 kebutuhan fungsional + 15 nonfungsional, keterlacakan temuan evaluasi |
| `user_stories.md` | 26 user story, prioritas, persona, rencana rilis demo |
| `alur_pengguna.md` | Diagram Mermaid: alur utama, analisis, fallback, review, laporan, login |
| `status_tiket.md` | Enum status, penanda review, aturan transisi, metrik, kasus tepi |
| `peran_dan_hak_akses.md` | Matriks admin/petugas, otorisasi rute, auth, audit |

Keputusan teknis: `docs/architecture/keputusan_teknis.md`.
Asumsi dan verifikasi awal: `docs/architecture/asumsi.md`.

## Ringkasan aturan inti

- Status: `BARU → DIPROSES → SELESAI / DITOLAK`.
- "Perlu Review" = `status=BARU && isReviewed=false` (bukan status enum).
- Confidence kategori < 0,70 → perlu review; nilai final sementara diisi AI, dikonfirmasi petugas.
- Prioritas selalu saran AI; tidak pernah otomatis final.
- AI gagal → tiket tetap tersimpan; klasifikasi manual.
- Mock → lencana MODE DEMO.
- Angka performa hanya dari `docs/evaluation/`; skor 1,0 Skenario A = data sintetis.
