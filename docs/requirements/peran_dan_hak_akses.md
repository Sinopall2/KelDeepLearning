# Peran dan Hak Akses

Dua peran: **ADMIN** dan **WARGA**. Hanya admin yang memiliki akun dan login. Warga memakai
portal publik tanpa akun. Semua pemeriksaan otorisasi dilakukan di server (middleware, route
handler, server component), bukan hanya menyembunyikan tombol.

---

## 1. Ringkasan peran

| Peran | Deskripsi | Cakupan |
|---|---|---|
| **ADMIN** | Staf/koordinator layanan | Login. Semua data tiket, dashboard, laporan, analisis AI, pengaturan, panel evaluasi, dan tiket manual. |
| **WARGA** | Masyarakat umum | Tanpa login. Hanya beranda, form keluhan, dan cek status tiket miliknya. Tidak dapat melihat daftar tiket, dashboard, laporan, atau halaman admin mana pun. |

Warga **bukan** baris pada tabel `User` dan tidak memiliki sesi. Tiket warga tetap tersimpan di
tabel `Ticket` dengan `sumber = "WARGA"` dan `createdById = null`.

---

## 2. Matriks hak akses

Keterangan: ✅ penuh, 👁️ hanya baca, — tidak ada.

| Fitur / aksi | ADMIN | WARGA |
|---|---|---|
| Beranda publik (`/`) | ✅ | ✅ |
| Sampaikan keluhan (`/keluhan`) | ✅ | ✅ |
| Cek status tiket (`/cek-status`) | ✅ | ✅ (dengan kode + token) |
| Login / logout (`/login`) | ✅ | — |
| Dashboard (`/dashboard`) | ✅ | — |
| Daftar tiket (`/tickets`) | ✅ | — |
| Detail tiket (`/tickets/[id]`) | ✅ | — |
| Buat tiket manual | ✅ | — |
| Analisis teks (`/analisis`) | ✅ | — |
| Koreksi kategori/prioritas | ✅ | — |
| Ubah status tiket + catatan | ✅ | — |
| Hapus tiket permanen | — | — (gunakan status `DITOLAK`) |
| Lihat audit log tiket | ✅ | — |
| Laporan (`/laporan`) | ✅ | — |
| Panel Evaluasi Model | ✅ | — |
| Pengaturan ambang confidence (`/pengaturan`) | ✅ | — |
| Melihat `PredictionLog` teknis | ✅ | — |
| Melihat nama/kontak pelapor | ✅ | — |

Catatan:

- Penghapusan tiket tidak disediakan agar audit trail utuh. Koreksi data salah dilakukan lewat
  status `DITOLAK` + catatan.
- Warga hanya menerima **kode tiket + token + pesan sukses** setelah mengirim keluhan. Hasil AI
  (kategori, prioritas, confidence) tidak pernah dikembalikan ke portal publik.

---

## 3. Otorisasi per rute

| Rute | Akses | Perilaku tanpa sesi |
|---|---|---|
| `/` | publik | tampil |
| `/keluhan` | publik | tampil |
| `/cek-status` | publik | tampil |
| `/login` | publik | tampil; redirect `/dashboard` bila sudah login |
| `/dashboard` | admin | redirect `/login?next=/dashboard` |
| `/tickets` | admin | redirect login |
| `/tickets/new` | admin | redirect login |
| `/tickets/[id]` | admin | redirect login |
| `/analisis` | admin | redirect login |
| `/laporan` | admin | redirect login |
| `/pengaturan` | admin | redirect login |
| `/api/auth/*` | publik | ditangani endpoint login/logout |
| `/api/public/keluhan` | publik | rate limit + validasi + honeypot |
| `/api/public/status` | publik | wajib kode + token yang cocok |
| `/api/ai/analyze` | admin | 401 JSON |
| `/api/tickets/*` | admin | 401 JSON |
| `/api/dashboard/*` | admin | 401 JSON |
| `/api/laporan/*` | admin | 401 JSON |

Aturan implementasi:

- Middleware hanya untuk redirect awal; **setiap** route handler tetap memanggil
  `requireApiUser()` / `requireApiAdmin()`, dan halaman admin memakai `requireUser()`.
- `/api/ai/analyze` memakai `requireApiAdmin()` secara eksplisit.
- Respons API konsisten: `401 { code: "UNAUTHENTICATED" }`, `403 { code: "FORBIDDEN" }`.
- Jangan pernah mengandalkan `id` dari client untuk menentukan pemilik/aktor; ambil dari sesi.

---

## 4. Aturan kepemilikan dan perubahan data

- Tiket tidak "dimiliki" secara eksklusif; semua admin dapat menangani tiket mana pun.
- `createdBy`, `updatedBy` diisi dari sesi admin. Untuk tiket warga, `createdById` bernilai
  `null` karena tidak ada akun; `pelaporNama` wajib diisi di validasi publik.
- Admin hanya dapat mengubah tiket, bukan menghapus.
- Koreksi hanya dapat dilakukan pada tiket yang belum `SELESAI`/`DITOLAK`.
- Admin tidak dapat mengubah `PredictionLog` atau `TicketEvent` (append-only).
- `trackingToken` hanya dibuat untuk tiket `WARGA`, bersifat rahasia, dan tidak pernah
  ditampilkan di daftar admin.

---

## 5. Autentikasi dan sesi

| Aspek | Keputusan |
|---|---|
| Metode | Kredensial email + password dengan cookie sesi bertanda tangan |
| Hash password | bcrypt (cost 10) |
| Sesi | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` di produksi; umur 8 jam |
| Logout | Hapus sesi + redirect `/login` |
| Login gagal | Pesan generik; tidak membedakan email tidak ada vs password salah |
| Rate limit login | 5 percobaan/menit per email+IP (in-memory) |
| Akun demo | `admin@demo.local`; password demo di README, bukan di UI publik |
| Reset password | Tidak ada self-service pada demo |
| Registrasi | Tidak ada |

Catatan: auth ini untuk demo akademik. Untuk produksi, tambahkan MFA, audit login,
dan kebijakan rotasi kunci.

---

## 6. Keamanan endpoint publik

| Kontrol | Implementasi |
|---|---|
| Validasi input | Zod: nama 2–80, kontak ≤120 (opsional), teks 20–1000, moda enum |
| Sanitasi | Normalisasi Unicode, hapus karakter kontrol/zero-width, rapikan spasi; render React meng-escape HTML |
| Honeypot | Field `website` harus kosong; terisi → 400 generik |
| Rate limit kiriman | 5 kiriman / 10 menit per IP (in-memory) |
| Rate limit cek status | 20 percobaan / 10 menit per IP (in-memory) |
| Token | 24 byte acak base64url (±192 bit), unik, dibandingkan konstan-waktu |
| Pesan error | Generik; tidak membedakan kode tidak ada vs token salah (404) |
| Data sensitif | Nama, kontak, teks penuh, dan hasil AI tidak pernah dikirim ke `/api/public/status` |

Keterbatasan: rate limit disimpan di memori proses. Bila aplikasi dijalankan dengan beberapa
instance, batas tidak dibagi antar-instance; gunakan penyimpanan bersama untuk produksi.

---

## 7. Audit dan akuntabilitas

Entri audit minimal:

| Aksi | Data yang dicatat |
|---|---|
| Login berhasil/gagal | email, IP (bila tersedia), waktu, hasil |
| Buat tiket admin | aktor, `ticketId`, ringkasan input |
| Buat tiket warga | `ticketId`, sumber `WARGA`, tanpa identitas akun |
| Ubah status | aktor, dari → ke, catatan |
| Koreksi AI | aktor, field, nilai AI → nilai final, alasan |

Audit log bersifat **append-only** dan hanya dapat dibaca dari UI admin.

---

## 8. Prinsip keamanan yang wajib dipatuhi

1. **Least privilege** — warga tidak memiliki sesi dan tidak dapat memanggil endpoint admin.
2. **Server-side enforcement** — UI hiding bukan kontrol keamanan.
3. **Validasi input** — Zod di server; batas panjang teks; sanitasi output React.
4. **Jangan log rahasia** — password, token, `AUTH_SECRET` tidak boleh masuk log.
5. **Data fiktif** — seed tidak boleh berisi data pribadi nyata.
6. **Error aman** — pesan ke pengguna tidak memuat stack trace/SQL.
7. **CSRF** — cookie `SameSite=Lax` dan endpoint mutasi hanya menerima JSON.
8. **Headers** — `X-Content-Type-Options: nosniff`, `Referrer-Policy`, CSP dasar bila memungkinkan.

---

## 9. Matriks ringkas untuk pengujian

| Kasus | Harapan |
|---|---|
| Akses `/tickets` tanpa sesi | redirect login dengan `next` |
| Panggil `GET /api/tickets` tanpa sesi | 401 |
| Panggil `POST /api/ai/analyze` tanpa sesi | 401 |
| Akses `/pengaturan` tanpa sesi | redirect login |
| Kirim keluhan dengan honeypot terisi | 400 generik |
| Kirim keluhan >5 kali / 10 menit dari IP sama | 429 + `Retry-After` |
| Cek status dengan token salah | 404 generik |
| Cek status tiket admin (tanpa token) | 404 generik |
| Login dengan password salah | pesan generik, tidak ada sesi |
| Hapus tiket (tidak ada UI/API) | 405/404 |
