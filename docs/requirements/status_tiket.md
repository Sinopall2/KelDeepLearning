# Status Tiket

Dokumen ini mendefinisikan siklus hidup tiket, aturan transisi, dan hubungan antara status
dengan penanda review. Implementasi skema mengikuti `docs/architecture/keputusan_teknis.md`
(ADR-05): **status** dan **review** adalah dua dimensi terpisah.

---

## 1. Status resmi

| Status | Arti | Warna badge | Nilai enum |
|---|---|---|---|
| **BARU** | Tiket tercatat, belum ditangani. | Biru | `BARU` |
| **DIPROSES** | Admin sedang menangani. | Indigo | `DIPROSES` |
| **SELESAI** | Penanganan tuntas. | Hijau | `SELESAI` |
| **DITOLAK** | Tidak dapat/tidak akan ditindaklanjuti (duplikat, spam, di luar cakupan, data tidak valid). | Merah | `DITOLAK` |

Alur utama: `BARU → DIPROSES → SELESAI` atau `BARU/DIPROSES → DITOLAK`.

---

## 2. Penanda "Perlu Review"

"Perlu Review" **bukan** status enum. Ini adalah kondisi tampilan:

```
status = BARU AND isReviewed = false
```

| Kondisi | `isReviewed` | Label UI |
|---|---|---|
| Confidence kategori < ambang (default 0,70) | `false` | **Perlu Review** — confidence rendah |
| Service AI tidak tersedia / prediksi manual | `false` | **Perlu Review** — klasifikasi manual |
| Teks memicu pola rawan (opsional) | `false` | **Perlu Review** — pola rawan |
| Admin sudah menyetujui atau mengoreksi | `true` | **Sudah direview** |

Catatan:

- Tiket `BARU` dengan confidence tinggi tetap `isReviewed=false` sampai admin menyetujui,
  tetapi **tidak** wajib menampilkan badge "Perlu Review" (badge dipakai untuk kasus berisiko).
- Review tidak mengubah status; review hanya menetapkan nilai final dan `isReviewed=true`.
- Tiket tidak boleh masuk `SELESAI`/`DITOLAK` tanpa nilai final kategori & prioritas
  (diisi AI atau manual).
- Sebelum review, `kategoriFinal`/`prioritasFinal` berisi **nilai sementara** dari AI dan
  selalu ditampilkan dengan penanda "Sementara · Saran AI". Nilai ini dipakai dashboard/laporan
  bersama indikator cakupan review.

---

## 3. Diagram status

```mermaid
stateDiagram-v2
    [*] --> BARU: Tiket dibuat
    BARU --> DIPROSES: Admin mulai menangani<br/>(syarat: nilai final terisi)
    BARU --> DITOLAK: Duplikat / spam / di luar cakupan<br/>(wajib alasan)
    DIPROSES --> SELESAI: Penanganan tuntas<br/>(wajib catatan)
    DIPROSES --> DITOLAK: Tidak dapat ditindaklanjuti<br/>(wajib alasan)
    SELESAI --> [*]
    DITOLAK --> [*]
```

---

## 4. Aturan transisi

| Dari | Ke | Aktor | Prasyarat | Wajib diisi | Efek samping |
|---|---|---|---|---|---|
| — | `BARU` | warga (publik) | nama 2–80, teks 20–1000, honeypot kosong, rate limit lolos | nama, kontak (opsional), moda (opsional), teks | Buat `Ticket` dengan `sumber=WARGA`, `createdById=null`, `trackingToken` acak; panggil AI seperti biasa; tiket tetap tersimpan bila AI gagal |
| — | `BARU` | admin | teks valid (10–2000 karakter) | teks, moda (opsional) | Buat `Ticket` dengan `sumber=ADMIN`, `PredictionLog` (bila AI dipanggil), `TicketEvent` "dibuat"; `kategoriFinal`/`prioritasFinal` = nilai AI sementara (null bila AI gagal) |
| `BARU` | `DIPROSES` | admin | `kategoriFinal` dan `prioritasFinal` terisi; `isReviewed=true` | catatan awal (opsional) | Set `startedAt`, `TicketEvent` "status" |
| `BARU` | `DITOLAK` | admin | alasan ≥ 10 karakter | alasan penolakan | Set `rejectedAt`, `TicketEvent` "ditolak" |
| `DIPROSES` | `SELESAI` | admin | catatan ≥ 10 karakter | catatan penanganan | Set `resolvedAt`, `TicketEvent` "selesai" |
| `DIPROSES` | `DITOLAK` | admin | alasan ≥ 10 karakter | alasan penolakan | Set `rejectedAt`, `TicketEvent` "ditolak" |

Transisi lain **ditolak** oleh server (HTTP 409) dan tidak muncul di UI:

- `SELESAI → *`, `DITOLAK → *` (final; reopen tidak termasuk demo).
- `BARU → SELESAI` (harus melalui `DIPROSES`).
- `DIPROSES → BARU`.

Bila di kemudian hari reopen dibutuhkan, tambahkan sebagai aksi admin dengan audit log;
jangan mengubah enum.

Tiket warga dan tiket admin memakai alur status yang sama. Perbedaannya hanya pada sumber,
pembuat (`createdById=null` untuk warga), dan keberadaan `trackingToken`. Warga hanya dapat
melihat `status` dan catatan publik lewat `/cek-status`; perubahan status tetap dilakukan admin.

---

## 5. Waktu dan metrik

| Field | Diisi saat | Dipakai untuk |
|---|---|---|
| `createdAt` | Tiket dibuat | Titik awal semua metrik |
| `startedAt` | Transisi pertama ke `DIPROSES` | Waktu tunggu awal (antrean) |
| `resolvedAt` | Transisi ke `SELESAI` | Waktu penyelesaian |
| `rejectedAt` | Transisi ke `DITOLAK` | Analisis penolakan |
| `updatedAt` | Setiap perubahan | Audit/daftar |

Definisi metrik:

- **Rata-rata waktu penyelesaian** = rata-rata(`resolvedAt − createdAt`) untuk tiket `SELESAI`.
  Tiket `DITOLAK` **tidak** dihitung.
- **Waktu tunggu awal** = `startedAt − createdAt` untuk tiket yang pernah `DIPROSES`.
- **Tiket aktif** = status `BARU` atau `DIPROSES`.
- **Perlu review** = `status='BARU' AND isReviewed=false` (sesuai kebutuhan F-02).
- Semua perhitungan memakai zona waktu `Asia/Jakarta` untuk pengelompokan harian.

Contoh tampilan durasi: `2 jam 15 menit`, `3 hari 4 jam`. Bila < 1 menit: `< 1 menit`.

---

## 6. Hubungan status dengan prioritas

| Kondisi | Perilaku |
|---|---|
| Prioritas AI = HIGH | Tetap "Saran AI"; tidak otomatis mempercepat/mengubah status. |
| Admin mengubah prioritas | `prioritasFinal` berubah; status tidak berubah otomatis. |
| Prioritas final belum diisi | Tidak bisa masuk `DIPROSES`; admin harus memilih. |
| Tiket `DITOLAK` | Prioritas tetap disimpan untuk analisis, tidak dipakai di antrean aktif. |

---

## 7. Kasus tepi

| Kasus | Penanganan |
|---|---|
| AI gagal saat tiket dibuat | Status tetap `BARU`, `kategoriFinal`/`prioritasFinal` null, `isReviewed=false`, alasan "klasifikasi manual". Admin mengisi manual sebelum `DIPROSES`. |
| Confidence kategori rendah | Status tetap `BARU`; badge "Perlu Review"; tetap di antrean. |
| Teks duplikat | Admin dapat menolak dengan alasan "duplikat" + tautan tiket asli di catatan. |
| Tiket di luar cakupan | Tolak dengan alasan; tetap tersimpan untuk audit. |
| Dua admin membuka tiket yang sama | Update status memakai pengecekan versi/`updatedAt`; bila konflik, tampilkan pesan "Tiket telah diperbarui, muat ulang". |
| Pengguna menekan aksi dua kali | Tombol dinonaktifkan saat submit; server idempoten terhadap transisi yang sama. |
| Tiket `SELESAI` lalu ada keluhan lanjutan | Buat tiket baru dan tautkan di catatan; jangan reopen. |

---

## 8. Pemetaan ke database (rencana Fase 7)

```prisma
enum TicketStatus {
  BARU
  DIPROSES
  SELESAI
  DITOLAK
}

model Ticket {
  status        TicketStatus @default(BARU)
  isReviewed    Boolean      @default(false)
  createdAt     DateTime     @default(now())
  startedAt     DateTime?
  resolvedAt    DateTime?
  rejectedAt    DateTime?
  // ...
}
```

Catatan portabilitas: bila target pindah ke MySQL/PostgreSQL, enum Prisma tetap valid.
Untuk SQLite, Prisma menyimpan enum sebagai string dengan validasi di lapisan aplikasi.

---

## 9. Label UI

| Kondisi | Label yang tampil |
|---|---|
| `BARU`, `isReviewed=false`, confidence rendah | **Perlu Review** (badge amber) + "Confidence rendah (0,xx)" |
| `BARU`, `isReviewed=false`, AI mati | **Perlu Review** + "Klasifikasi manual" |
| `BARU`, `isReviewed=false`, pola rawan | **Perlu Review** + "Pola rawan: bagasi rusak" |
| `BARU`, `isReviewed=true` | **Baru** |
| `DIPROSES` | **Diproses** |
| `SELESAI` | **Selesai** |
| `DITOLAK` | **Ditolak** |

Badge selalu menyertakan teks, bukan hanya warna (aksesibilitas).
