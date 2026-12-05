# Peran dan Hak Akses

Dua peran: **admin** dan **petugas**. Tidak ada registrasi publik. Semua pemeriksaan
otorisasi dilakukan di server (route handler / server action), bukan hanya menyembunyikan tombol.

---

## 1. Ringkasan peran

| Peran | Deskripsi | Cakupan |
|---|---|---|
| **admin** | Koordinator/kepala layanan | Semua data tiket, laporan, pengaturan, manajemen pengguna, panel evaluasi. |
| **petugas** | Staf layanan | Membuat, membaca, mereview, mengoreksi, dan menangani tiket. Tidak dapat mengubah pengaturan atau pengguna. |
| **pengunjung** | Belum login | Hanya `/login`; tidak ada akses data. |

---

## 2. Matriks hak akses

Keterangan: ✅ penuh, 👁️ hanya baca, ⚙️ hanya pengaturan terkait, — tidak ada.

| Fitur / aksi | admin | petugas |
|---|---|---|
| Login / logout | ✅ | ✅ |
| Dashboard (`/dashboard`) | ✅ | ✅ |
| Daftar tiket (`/tickets`) | ✅ | ✅ |
| Detail tiket (`/tickets/[id]`) | ✅ | ✅ |
| Buat tiket | ✅ | ✅ |
| Analisis teks (`/analisis`) | ✅ | ✅ |
| Koreksi kategori/prioritas | ✅ | ✅ |
| Ubah status tiket | ✅ | ✅ |
| Hapus tiket permanen | — | — (tidak disediakan; gunakan DITOLAK) |
| Lihat audit log tiket | ✅ | ✅ |
| Laporan (`/laporan`) | ✅ | 👁️ |
| Ekspor CSV / cetak laporan | ✅ | ✅ |
| Panel Evaluasi Model | ✅ | 👁️ |
| Pengaturan ambang confidence (`/pengaturan`) | ✅ | — |
| Mengaktifkan hint pola rawan | ✅ | — |
| Manajemen pengguna | ✅ | — |
| Melihat `PredictionLog` teknis | ✅ | 👁️ (ringkas di detail tiket) |
| Melihat status/versi model (`/health`) | ✅ | ✅ |
| Mengubah `.env` / konfigurasi service | — (di luar aplikasi) | — |

Catatan:

- "👁️ Laporan" untuk petugas: boleh melihat ringkasan dan mengekspor, tetapi tidak mengubah
  konfigurasi atau data sumber.
- Penghapusan tiket tidak disediakan agar audit trail utuh. Koreksi data salah dilakukan lewat
  status `DITOLAK` + catatan.

---

## 3. Otorisasi per rute

| Rute | Akses | Perilaku tanpa sesi | Perilaku peran salah |
|---|---|---|---|
| `/login` | publik | tampil | redirect `/dashboard` bila sudah login |
| `/dashboard` | admin, petugas | redirect `/login?next=/dashboard` | — |
| `/tickets` | admin, petugas | redirect login | — |
| `/tickets/baru` | admin, petugas | redirect login | — |
| `/tickets/[id]` | admin, petugas | redirect login | — |
| `/analisis` | admin, petugas | redirect login | — |
| `/laporan` | admin, petugas (baca) | redirect login | — |
| `/pengaturan` | admin | redirect login | 403 + halaman "Akses ditolak" |
| `/api/settings/*` | admin | 401 JSON | 403 JSON |
| `/api/users/*` | admin | 401 JSON | 403 JSON |
| `/api/dashboard/*` | admin, petugas | 401 JSON | — |
| `/api/tickets/*` | admin, petugas | 401 JSON | — |
| `/api/ai/analyze` | admin, petugas | 401 JSON | — |
| `/api/reports/*` | admin, petugas | 401 JSON | — |

Aturan implementasi:

- Middleware hanya untuk redirect awal; **setiap** route handler tetap memanggil `requireUser()` /
  `requireAdmin()`.
- Respons API konsisten: `401 { code: "UNAUTHENTICATED" }`, `403 { code: "FORBIDDEN" }`.
- Jangan pernah mengandalkan `id` dari client untuk menentukan pemilik/aktor; ambil dari sesi.

---

## 4. Aturan kepemilikan dan perubahan data

- Tiket tidak "dimiliki" secara eksklusif; semua petugas dapat menangani tiket mana pun
  (model tim layanan). Bila diperlukan, tampilkan "sedang dibuka oleh" sebagai informasi,
  bukan penguncian keras.
- `createdBy`, `updatedBy` diisi dari sesi.
- Petugas hanya dapat mengubah tiket, bukan menghapus.
- Koreksi hanya dapat dilakukan pada tiket yang belum `SELESAI`/`DITOLAK`.
  Bila perlu koreksi setelah selesai, admin dapat membuka kembali (fitur opsional) dengan audit.
- Admin tidak dapat mengubah `PredictionLog` atau `TicketEvent` (append-only).

---

## 5. Autentikasi dan sesi

| Aspek | Keputusan |
|---|---|
| Metode | Auth.js Credentials (email + password) |
| Hash password | bcrypt (cost ≥ 10) atau argon2id |
| Sesi | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi; umur 8 jam |
| Logout | Hapus sesi + redirect `/login` |
| Login gagal | Pesan generik; tidak membedakan email tidak ada vs password salah |
| Rate limit | Minimal 5 percobaan/menit per email+IP (implementasi sederhana di memori) |
| Akun demo | `admin@demo.local`, `petugas@demo.local`; password demo di README, bukan di UI publik |
| Reset password | Tidak ada self-service pada demo; admin dapat mengganti (opsional) |
| Registrasi | Tidak ada |

Catatan: auth ini untuk demo akademik. Untuk produksi, tambahkan MFA, audit login,
dan kebijakan rotasi kunci.

---

## 6. Manajemen pengguna (admin, opsional)

- Tambah pengguna: email unik, nama, peran (`admin`/`petugas`), password awal.
- Nonaktifkan pengguna: set `isActive=false`; sesi aktif dicabut pada login berikutnya
  (atau segera bila memakai pengecekan DB per request).
- Tidak dapat menonaktifkan akun admin terakhir.
- Semua aksi dicatat di audit log.

---

## 7. Audit dan akuntabilitas

Entri audit minimal:

| Aksi | Data yang dicatat |
|---|---|
| Login berhasil/gagal | email, IP (bila tersedia), waktu, hasil |
| Buat tiket | aktor, `ticketId`, ringkasan input |
| Ubah status | aktor, dari → ke, catatan |
| Koreksi AI | aktor, field, nilai AI → nilai final, alasan |
| Ubah pengaturan | aktor, key, nilai lama → baru |
| Manajemen pengguna | aktor, target, aksi |

Audit log bersifat **append-only** dan hanya dapat dibaca dari UI.

---

## 8. Prinsip keamanan yang wajib dipatuhi

1. **Least privilege** — petugas tidak dapat mengubah pengaturan/pengguna.
2. **Server-side enforcement** — UI hiding bukan kontrol keamanan.
3. **Validasi input** — Zod di server; batas panjang teks; sanitasi output React.
4. **Jangan log rahasia** — password, token, `AUTH_SECRET` tidak boleh masuk log.
5. **Data fiktif** — seed tidak boleh berisi data pribadi nyata.
6. **Error aman** — pesan ke pengguna tidak memuat stack trace/SQL.
7. **CSRF** — gunakan proteksi bawaan Auth.js / token untuk mutasi.
8. **Headers** — `X-Content-Type-Options: nosniff`, `Referrer-Policy`, CSP dasar bila memungkinkan.

---

## 9. Matriks ringkas untuk pengujian (Fase 10)

| Kasus | Harapan |
|---|---|
| Akses `/pengaturan` sebagai petugas | 403 / halaman akses ditolak |
| Panggil `PATCH /api/settings` tanpa sesi | 401 |
| Panggil `PATCH /api/settings` sebagai petugas | 403 |
| Akses `/tickets` tanpa sesi | redirect login dengan `next` |
| Login dengan password salah | pesan generik, tidak ada sesi |
| Logout lalu tekan back | halaman terproteksi tidak menampilkan data |
| Ekspor CSV sebagai petugas | diizinkan |
| Hapus tiket (tidak ada UI/API) | 405/404 |
