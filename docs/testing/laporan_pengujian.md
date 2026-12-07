# Laporan Pengujian — Fase 10

Tanggal pengujian: **7 Desember 2026** (pembaruan untuk peran admin + portal warga)
Lingkup: aplikasi web (`web/`), layanan AI (`ml-service/`), regresi model, dan dua alur
end-to-end. Semua pengujian dijalankan tanpa Docker dan tanpa mengubah isi
`docs/evaluation/`, `data/splits/`, maupun `ml-service/models/`.

---

## 1. Ringkasan hasil

| Area | Perintah | Hasil | Status |
|---|---|---|---|
| Unit & route handler web | `cd web && npm test` (Vitest 5.1.2) | **55 passed** (8 berkas, 1,35 dtk) | ✅ |
| Layanan AI | `cd ml-service && .venv\Scripts\python.exe -m pytest -q` | **23 passed** (11,28 dtk) | ✅ |
| Regresi model | `python scripts/regression_check.py` (ml-service asli aktif) | **40/40 konsisten** | ✅ |
| End-to-end | `cd web && npm run test:e2e` (Playwright 1.65.2 + Chrome) | **2 passed** (23,6 dtk) | ✅ |
| Type check | `cd web && npx tsc --noEmit` | Lulus tanpa error | ✅ |
| Build produksi | `cd web && npm run build` | Lulus (7 Desember 2026) | ✅ |

Tidak ada kasus uji yang gagal. Kegagalan awal Playwright lama (tombol **Masuk** tetap disabled)
disebabkan pengujian membuka `http://127.0.0.1:3000` sementara server dev Next.js berjalan
sebagai origin `http://localhost:3000`; Next.js memblokir resource dev lintas origin sehingga
hidrasi React tidak berjalan. Konfigurasi E2E diubah memakai `localhost` dan alur lulus.

Pada pembaruan 7 Desember 2026, `ticket-flow.spec.ts` sempat gagal karena halaman detail
merender **dua** elemen `role="status"` (banner review dan banner MODE DEMO). Asersi diubah
menjadi mencari teks "Nilai final disimpan" secara langsung; alur admin dan alur warga
kemudian lulus bersama.

---

## 2. Lingkungan pengujian

| Komponen | Versi / keterangan |
|---|---|
| Sistem operasi | Windows, 12 logical core, RAM 16 GB |
| Node.js / npm | v24.18.0 / 11.16.0 |
| Next.js / React | 16.5.0 / 19.3.1 (Turbopack) |
| Vitest / Playwright | 5.1.2 / 1.65.2 (channel `chrome`) |
| Python | 3.14.3 |
| torch / transformers | 2.15.0+cpu / 5.26.0 |
| Database | SQLite `web/prisma/dev.db` (data seed + data uji E2E) |
| ml-service | `http://127.0.0.1:8000`, `is_mock=false`, device `cpu` |

Pengujian E2E menulis tiket dan koreksi nyata ke database demo. Agar tidak bergantung pada
jumlah data awal, asersi laporan memakai selisih relatif (`total + 1`, `koreksiKategori + 1`).

---

## 3. Kasus uji web — Vitest (55 kasus)

Berkas: `web/tests/rules.test.ts`, `ticket-filters.test.ts`, `api-analyze-route.test.ts`,
`api-tickets-route.test.ts`, `api-correction-route.test.ts`, `api-public-keluhan-route.test.ts`,
`api-public-status-route.test.ts`, `mlClient.test.ts`.
Route handler diuji dengan Prisma palsu in-memory dan `@/lib/mlClient` di-mock. Prisma palsu
kini mendukung operator `not` dan relasi `Ticket.events` (filter `tipe`, `orderBy`, `take`,
`select`) agar endpoint cek status dapat diuji.

| ID | Skenario | Langkah | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| U-01 | Ambang default | `getConfidenceThreshold()` dengan `CONFIDENCE_THRESHOLD` kosong | 0,70 | 0,70 | ✅ |
| U-02 | Ambang dari env | Set `CONFIDENCE_THRESHOLD=0.82` | 0,82 | 0,82 | ✅ |
| U-03 | Ambang tidak valid | Set `bukan-angka`, `-0.1`, `1.1`, `NaN` | Kembali ke 0,70 | 0,70 | ✅ |
| U-04 | Review di bawah ambang | `evaluateReview(confidence 0,69, ambang 0,70)` | `needsReview=true`, alasan memuat ambang | Sesuai | ✅ |
| U-05 | Confidence tepat di ambang | `evaluateReview(0,70, 0,70)` | `needsReview=false`, alasan `null` | Sesuai | ✅ |
| U-06 | Ambang kustom | Confidence 0,75 dan 0,85 dengan ambang 0,80 | true lalu false | Sesuai | ✅ |
| U-07 | Hasil MODE DEMO | `evaluateReview(0,99, isMock=true)` | `needsReview=true`, alasan "MODE DEMO" | Sesuai | ✅ |
| U-08 | Format confidence | `formatConfidence(0,7)` dan `(0,9392)` | `"0,70"` dan `"0,94"` | Sesuai | ✅ |
| U-09 | Filter kosong | `parseTicketFilters({})` | Nilai default (`sort=terbaru`, `page=1`, `perPage=10`) | Sesuai | ✅ |
| U-10 | Filter valid | Isi seluruh parameter valid | Semua nilai terbaca, `q` di-trim | Sesuai | ✅ |
| U-11 | Filter tidak valid | Enum, tanggal, dan pagination salah | Nilai tidak valid diabaikan, kembali ke default | Sesuai | ✅ |
| U-12 | Parameter array | `status=["BARU","SELESAI"]` | Dipilih nilai pertama (`BARU`) | Sesuai | ✅ |
| U-13 | Tanpa filter | `buildTicketWhere(parseTicketFilters({}))` | Objek `{}` | `{}` | ✅ |
| U-14 | Gabungan filter | q, status, kategori, prioritas, moda, sumber | `AND` berisi enam klausa yang benar | Sesuai | ✅ |
| U-15 | Batas hari WIB | Filter `dari=2026-12-01`, `sampai=2026-12-06` | `gte` 2026-11-30T17:00Z, `lte` 2026-12-06T16:59:59.999Z | Sesuai | ✅ |
| U-16 | Antrean review | `review=needed` | `status=BARU AND isReviewed=false` | Sesuai | ✅ |
| U-17 | Ambang dari `Setting` | Setting `confidenceThreshold=0.90`, confidence 0,85 | 200, `threshold=0.9`, `needsReview=true` | Sesuai | ✅ |
| U-18 | Confidence di atas ambang | Confidence 0,95 | 200, `needsReview=false` | Sesuai | ✅ |
| U-19 | Timeout AI | `predictComplaint` melempar `timeout` | 504 `AI_TIMEOUT` | Sesuai | ✅ |
| U-20 | AI tidak tersedia | `predictComplaint` melempar `unavailable` | 503 `AI_UNAVAILABLE` | Sesuai | ✅ |
| U-21 | Teks analisis terlalu pendek | `POST /api/ai/analyze` teks "rusak" | 400 `VALIDATION_ERROR`, predictor tidak dipanggil | Sesuai | ✅ |
| U-22 | Body bukan JSON | Kirim body `bukan-json` | 400 `INVALID_JSON` | Sesuai | ✅ |
| U-23 | Simpan koreksi | Ubah kategori/prioritas final dan alasan | Final tersimpan, `isReviewed=true`, `Correction` tercatat | Sesuai | ✅ |
| U-24 | Final sama dengan AI | Simpan nilai yang sama dengan prediksi | Tidak ada `Correction` baru | Sesuai | ✅ |
| U-25 | Kategori tidak dikenal | Kirim kategori di luar daftar | Ditolak (400) | Sesuai | ✅ |
| U-26 | Tiket tidak ditemukan | Koreksi tiket dengan id tidak ada | 404 | Sesuai | ✅ |
| U-27 | Buat tiket normal | `POST /api/tickets` dengan AI sukses | 201, tiket + prediksi + `PredictionLog` + event `DIBUAT` | Sesuai | ✅ |
| U-28 | AI gagal saat buat tiket | `predictComplaint` melempar `unavailable` | 201, tiket tetap ada, `ai=null`, log `errorCode=unavailable` | Sesuai | ✅ |
| U-29 | Teks tiket terlalu pendek | Teks "pendek" | 400 `VALIDATION_ERROR`, predictor tidak dipanggil | Sesuai | ✅ |
| U-30 | Tanpa sesi | `getSessionUser()` → `null` | 401 `UNAUTHENTICATED` | Sesuai | ✅ |
| U-31 | Filter daftar tiket | `GET /api/tickets` dengan status dan `review=needed` | Hanya tiket yang cocok dikembalikan | Sesuai | ✅ |
| U-32 | Normalisasi URL mlClient | Env berakhiran slash | Slash dihapus, batas env terbaca | Sesuai | ✅ |
| U-33 | Env mlClient tidak valid | Timeout/retry bukan angka | Memakai nilai default | Sesuai | ✅ |
| U-34 | Kontrak permintaan | Kirim teks + `transport_mode` | Payload benar dan respons tervalidasi | Sesuai | ✅ |
| U-35 | Retry 5xx | Respons 500 dua kali | Dicoba ulang satu kali | Sesuai | ✅ |
| U-36 | Tanpa retry 4xx | Respons 400 | Tidak diulang | Sesuai | ✅ |
| U-37 | Respons melanggar kontrak | JSON tanpa field wajib | Ditolak tanpa retry | Sesuai | ✅ |
| U-38 | Gangguan jaringan | Fetch melempar error jaringan | `unavailable` setelah retry | Sesuai | ✅ |
| U-39 | Timeout | Fetch melebihi batas waktu | `timeout` setelah retry | Sesuai | ✅ |
| U-40 | Keluhan warga tanpa sesi | `POST /api/public/keluhan` dengan nama, kontak, moda, teks | 201; respons hanya `kode`, `token`, `message`; tiket `sumber=WARGA`, `status=BARU`, `createdById=null`, token acak; hasil AI tersimpan tetapi tidak dikembalikan | Sesuai | ✅ |
| U-41 | AI gagal saat keluhan warga | `predictComplaint` melempar `unavailable` | 201; tiket tetap tersimpan, `kategoriAi=null`, `PredictionLog` gagal; warga tidak melihat detail error | Sesuai | ✅ |
| U-42 | Sanitasi input publik | Nama `"  <Budi>   Fiktif  "`, kontak dan teks mengandung zero-width | Nama menjadi `"Budi Fiktif"`, kontak/teks dibersihkan sebelum disimpan | Sesuai | ✅ |
| U-43 | Honeypot terisi | Field `website` diisi | 400 generik `INVALID_BODY`, tidak ada tiket, predictor tidak dipanggil | Sesuai | ✅ |
| U-44 | Validasi keluhan publik | Nama 1 karakter dan teks terlalu pendek | 400 `VALIDATION_ERROR`; field `nama` dan `teks` dilaporkan | Sesuai | ✅ |
| U-45 | Rate limit kiriman | Enam kiriman dari IP yang sama dalam 10 menit | Lima pertama 201; keenam 429 `RATE_LIMITED` + `Retry-After`; IP lain tetap 201 | Sesuai | ✅ |
| U-46 | Cek status benar | Kode + token tiket warga dengan dua event `STATUS` | 200; status, label, dan **catatan STATUS terakhir** dikembalikan | Sesuai | ✅ |
| U-47 | Catatan publik default | Tiket `BARU` tanpa event `STATUS` | 200; catatan umum "sudah diterima" | Sesuai | ✅ |
| U-48 | Catatan internal tidak bocor | Event `CATATAN` internal lebih baru dari event `STATUS` | Catatan internal tidak dikembalikan | Sesuai | ✅ |
| U-49 | Token salah | Kode benar, token panjang tetapi tidak cocok | 404 generik; respons tidak memuat nama, teks, atau hasil AI | Sesuai | ✅ |
| U-50 | Tiket admin tanpa token | Kode tiket `sumber=ADMIN`, `trackingToken=null` | 404 generik | Sesuai | ✅ |
| U-51 | Format cek status tidak valid | Kode `BUKAN-KODE`, token terlalu pendek | 400 `VALIDATION_ERROR` | Sesuai | ✅ |
| U-52 | Rate limit cek status | Dua puluh satu percobaan dari IP yang sama dalam 10 menit | Dua puluh pertama 200; berikutnya 429 + `Retry-After` | Sesuai | ✅ |
| U-53 | `GET /api/tickets` tanpa sesi | `getSessionUser()` → `null` | 401 `UNAUTHENTICATED` | Sesuai | ✅ |
| U-54 | `POST /api/ai/analyze` tanpa sesi | `getSessionUser()` → `null` | 401 `UNAUTHENTICATED`; predictor tidak dipanggil | Sesuai | ✅ |

---

## 4. Kasus uji ml-service — pytest (23 kasus)

Berkas: `ml-service/tests/test_api.py`, `test_fallback.py`, `test_mock_predictor.py`,
`test_real_models.py`. Uji model asli memuat ±950 MB dan berjalan di CPU.

| ID | Skenario | Langkah | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| M-01 | Health mode mock | `GET /health` pada app dengan `MockPredictor` | 200, `degraded`, `is_mock=true`, `max_length=128`, alasan fallback | Sesuai | ✅ |
| M-02 | Kontrak `/predict` | Kirim teks + `transport_mode` | 200, field lengkap, label valid, confidence = max probabilitas | Sesuai | ✅ |
| M-03 | Tanpa `transport_mode` | Kirim hanya teks | 200, prioritas valid | Sesuai | ✅ |
| M-04 | Body kosong | `{}` | 422 | 422 | ✅ |
| M-05 | Teks kosong | `{"text": ""}` | 422 | 422 | ✅ |
| M-06 | Teks hanya spasi | `{"text": "   "}` | 422 | 422 | ✅ |
| M-07 | Teks melebihi batas | 2.001 karakter | 422 | 422 | ✅ |
| M-08 | Tipe `transport_mode` salah | `transport_mode: 123` | 422 | 422 | ✅ |
| M-09 | `transport_mode` terlalu panjang | 51 karakter | 422 | 422 | ✅ |
| M-10 | Model tidak ada | `MOCK_MODE=auto`, folder model kosong | Fallback ke mock | Sesuai | ✅ |
| M-11 | `MOCK_MODE=always` | Muat predictor | Langsung mock tanpa memuat model | Sesuai | ✅ |
| M-12 | `MOCK_MODE=never` | Folder model kosong | `FileNotFoundError` | Sesuai | ✅ |
| M-13 | Kontrak mock | Prediksi teks umum | Probabilitas berjumlah 1, label valid | Sesuai | ✅ |
| M-14 | Kata kunci mock | Teks dengan kata kunci kategori/prioritas | Label sesuai aturan mock | Sesuai | ✅ |
| M-15 | Teks tak dikenal | Teks tanpa kata kunci | Prioritas `LOW` | Sesuai | ✅ |
| M-16 | `transport_mode` diabaikan mock | Dua moda berbeda, teks sama | Label sama | Sesuai | ✅ |
| M-17 | Teks kosong (mock) | `""` | `ValueError` | Sesuai | ✅ |
| M-18 | Teks spasi (mock) | `"   "` | `ValueError` | Sesuai | ✅ |
| M-19 | Teks newline/tab (mock) | `"\n\t"` | `ValueError` | Sesuai | ✅ |
| M-20 | Kontrak model asli | Prediksi "Bagasi saya rusak…" | `is_mock=false`, label valid, probabilitas ≈ 1, latensi > 0 | Sesuai | ✅ |
| M-21 | Health model asli | `predictor.health()` | `status=ok`, `is_mock=false`, `device=cpu`, kedua model loaded | Sesuai | ✅ |
| M-22 | Prediksi batch | Dua teks sekaligus | Dua hasil valid | Sesuai | ✅ |
| M-23 | Endpoint dengan model asli | `GET /health` + `POST /predict` | 200, `is_mock=false`, label valid, latensi > 0 | Sesuai | ✅ |

---

## 5. Regresi model — `scripts/regression_check.py`

Skrip mengambil 20 contoh salah prediksi dari
`docs/evaluation/errors/errors_B_kategori_IndoBERT.csv` (label aktual vs prediksi Tahap 4)
dan 20 contoh yang diprediksi benar, lalu memanggil `POST /predict` pada ml-service asli.
Konsisten berarti label kategori yang dikembalikan sama dengan hasil Tahap 4.

| ID | Skenario | Langkah | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| R-01 | 20 contoh salah | Kirim 20 teks, bandingkan dengan `Pred_IndoBERT` | 20/20 sama | 20/20 sama | ✅ |
| R-02 | 20 contoh benar | Kirim 20 teks, bandingkan dengan label aktual | 20/20 sama | 20/20 sama | ✅ |

Ringkasan keluaran: `Total 40, konsisten 40, beda 0` — "Semua contoh konsisten dengan hasil
Tahap 4." Service melaporkan `status=ok`, `is_mock=false`, device `cpu`, versi
`indobert_B_kategori+indobert_A_prioritas`.

---

## 6. Kasus uji end-to-end — Playwright (2 alur)

Berkas: `web/e2e/ticket-flow.spec.ts` dan `web/e2e/warga-flow.spec.ts`. Alur admin mencakup
login → analisis → buat tiket → koreksi → dashboard → laporan. Alur warga mencakup kirim
keluhan tanpa login → cek status → login admin → temukan tiket di daftar dan detail. Server
dev dan ml-service yang sudah berjalan dipakai ulang (`reuseExistingServer`); bila harus
dimulai sendiri, ml-service memakai `MOCK_MODE=always`.

| ID | Skenario | Langkah | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| E-01 | Alur admin lengkap | 1) Login `admin@demo.local`; 2) buka `/analisis`, isi teks bus terlambat + moda BUS, klik **Analisis**; 3) klik **Buat tiket dari analisis ini**, isi nama pelapor, simpan; 4) koreksi kategori ke **Keamanan**, prioritas **High**, isi alasan, simpan; 5) buka `/dashboard`; 6) buka `/laporan` | 1) Masuk ke `/tickets`; 2) panel **Hasil AI** dan disclaimer prioritas tampil; 3) halaman detail tiket dengan kode `TKT-…`; 4) status "Nilai final disimpan" dan "Sudah direview"; 5) kode tiket muncul di daftar HIGH terbaru; 6) total tiket +1 dan koreksi kategori +1 | Semua asersi lulus (11,8 dtk) | ✅ |
| E-02 | Alur warga lengkap | 1) Buka `/` tanpa sesi; 2) isi `/keluhan` (nama, kontak, moda BUS, teks); 3) ambil kode + token dari panel sukses; 4) klik **Cek status tiket**, isi token, cek status; 5) login admin, buka `/tickets?q=<kode>`; 6) buka detail tiket | 1) Beranda publik tampil; 2) panel "Keluhan berhasil dikirim"; 3) kode `TKT-…`, token ≥ 20 karakter, tautan cek status hanya membawa kode; 4) status **Baru** + catatan "sudah diterima", nama/kontak tidak tampil; 5) baris tiket menampilkan badge **Warga** dan nama pelapor; 6) detail menampilkan "Warga (tanpa akun)", nama, dan kontak | Semua asersi lulus (3,2 dtk) | ✅ |

Catatan: pengujian lama sempat gagal karena origin `127.0.0.1` berbeda dari origin server dev
`localhost`, sehingga Next.js memblokir resource dev dan React tidak terhidrasi. Perbaikan:
`baseURL` dan URL `webServer` memakai `localhost`.

---

## 7. Tiga skenario Fase 9

Angka di bawah dikutip dari `docs/architecture/asumsi.md` §6.1 (bukan pengukuran baru).

| ID | Skenario | Langkah | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| S-01 | Tiket normal (ml-service hidup) | Buat tiket saat layanan AI aktif, lalu koreksi prioritas | 201, prediksi tersimpan, `PredictionLog` sukses, koreksi tercatat | 201; kategori `KETEPATAN_WAKTU` confidence 0,9392; `needsReview=false`; koreksi `MEDIUM → HIGH` tercatat di `Correction` | ✅ |
| S-02 | Tiket confidence rendah | Buat tiket "Bagasi saya rusak…", lalu koreksi kategori | 201, `needsReview=true`, alasan di bawah ambang, koreksi tercatat | 201; `KETEPATAN_WAKTU` confidence 0,4834; `needsReview=true` ("di bawah ambang 0,70"); koreksi `KETEPATAN_WAKTU → KEAMANAN` tercatat | ✅ |
| S-03 | Tiket saat ml-service mati | Matikan layanan, buat tiket, nyalakan lagi, analisis ulang | 201 tanpa prediksi, `PredictionLog` gagal, analisis ulang berhasil | 201; `ai=null`, `isReviewed=false`; log gagal `errorCode=unavailable`; setelah layanan hidup, analisis ulang 200 → `FASILITAS` 0,9919 + event `ANALISIS_ULANG` | ✅ |

---

## 8. Latensi

Angka resmi 50 prediksi per tiket (batch 1, CPU, setelah 3 pemanasan) dari
`docs/architecture/asumsi.md` §4.6:

| Metrik | Eksternal (per tiket) | Internal (`latency_ms` prediktor) |
|---|---:|---:|
| Rata-rata | **129,38 ms** | 129,36 ms |
| Median | 128,16 ms | 128,15 ms |
| p95 | 156,71 ms | 156,47 ms |
| Min / maks | 106,24 / 210,43 ms | — |

Pada eksekusi regresi 6 Desember 2026, 40 panggilan HTTP berurutan menghasilkan
rata-rata 141,74 ms, median 134,38 ms, p95 182,74 ms (min 113,87 ms, maks 213,89 ms).
Perbedaan ini wajar karena beban mesin saat pengujian; **angka resmi tetap §4.6**.

---

## 9. Keterbatasan yang diketahui

1. **Prioritas hanya saran AI.** F1-Macro prioritas IndoBERT 0,4828 (Accuracy 0,4673);
   kelas LOW dan MEDIUM sering tertukar. Nilai final selalu ditetapkan admin.
2. **Skor Skenario A 1,0 berasal dari data sintetis** dan tidak boleh dipakai sebagai klaim
   akurasi dunia nyata. Angka yang berlaku adalah Skenario B kategori: Accuracy 0,7725,
   F1-Macro 0,7778 (IndoBERT).
3. **Pola kesalahan kategori yang diketahui** (Skenario B, 134 dari 589 salah):
   "bagasi rusak" cenderung diprediksi `KETEPATAN_WAKTU` (39 kasus),
   "proses boarding lambat" → `KEAMANAN` (45 kasus),
   "penolakan penumpang" → `INFORMASI_LAYANAN` (28) atau `KEAMANAN` (17).
   Karena itu tersedia ambang confidence, jalur review manual, dan hint pola rawan.
4. **Empat kerentanan npm audit tingkat tinggi** (`@prisma/config`, `deepmerge-ts`, `effect`,
   `prisma`) belum diperbaiki karena perbaikannya memerlukan upgrade mayor Prisma 7.10.1.
   Aplikasi berjalan pada Prisma 6.19.3; risiko dinilai dapat diterima untuk demo lokal.
5. **E2E menulis data nyata ke database demo**, sehingga jumlah tiket/koreksi bertambah setiap
   kali dijalankan. Jalankan `npm run db:seed` bila ingin mengembalikan data demo.
6. **Latensi diukur di CPU** tanpa GPU; mesin dengan sumber daya lebih kecil dapat lebih lambat.
   Model ±950 MB membutuhkan RAM minimal sekitar 4 GB.
7. **Uji model asli bergantung pada ketersediaan folder model.** Bila folder model tidak ada,
   `test_real_models.py` di-skip dan layanan memakai mock (`is_mock=true`, lencana MODE DEMO).
8. **Rate limit portal publik disimpan di memori proses.** Batas 5 kiriman/10 menit dan
   20 cek status/10 menit per IP tidak dibagi antar-instance dan hilang saat server restart.
   Pengujian hanya membuktikan perilaku pada satu instance; produksi memerlukan penyimpanan
   bersama dan identifikasi IP dari proxy tepercaya.
9. **Token status tidak dapat dipulihkan.** Token hanya ditampilkan sekali saat keluhan
   dikirim; bila warga kehilangan token, status tidak dapat dibuka lewat portal publik.
   Ini disengaja untuk mencegah enumerasi, tetapi menjadi keterbatasan demo.

---

## 10. Kesimpulan

Seluruh pengujian lulus: 55 kasus Vitest, 23 kasus pytest, 40/40 regresi model, dan 2 alur
E2E (admin dan warga). Pipeline AI konsisten dengan hasil Tahap 4, aturan bisnis (ambang
confidence, fallback, koreksi) berjalan sesuai rancangan, alur admin dari analisis sampai
laporan terbukti bekerja, dan portal publik membuktikan warga dapat mengirim keluhan serta
mengecek status tanpa akun tanpa membocorkan data pribadi atau hasil AI.
