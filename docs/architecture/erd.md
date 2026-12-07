# ERD Database Tiket (Fase 7)

Sumber implementasi: `web/prisma/schema.prisma`.
Database demo: SQLite (`web/prisma/dev.db`), dengan skema yang dijaga portabel agar dapat
dipindah ke PostgreSQL/MySQL hanya dengan mengganti `provider` dan `DATABASE_URL`.

Status, kategori, prioritas, peran, dan tipe event disimpan sebagai `String` (bukan enum
Prisma) agar kompatibel dengan SQLite. Validasi nilai dilakukan di lapisan aplikasi (Zod)
dan daftar nilai resmi tetap mengikuti `docs/requirements/status_tiket.md` serta
`docs/architecture/asumsi.md`.

---

## 1. Diagram relasi

```mermaid
erDiagram
    User ||--o{ Ticket : "createdBy"
    User ||--o{ Ticket : "updatedBy"
    User ||--o{ TicketEvent : "actor"
    User ||--o{ Correction : "actor"
    User ||--o{ Setting : "updatedBy"

    Ticket ||--o{ TicketEvent : "memiliki"
    Ticket ||--o{ PredictionLog : "memiliki"
    Ticket ||--o{ Correction : "memiliki"

    User {
        string id PK
        string email UK
        string nama
        string passwordHash
        string peran "admin"
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    Ticket {
        string id PK
        string kode UK "TKT-YYYYMMDD-NNNN"
        string teks
        string moda "opsional"
        string pelaporNama "wajib untuk tiket WARGA, opsional untuk ADMIN"
        string pelaporKontak "opsional, hanya terlihat admin"
        string sumber "WARGA | ADMIN"
        string trackingToken UK "acak, hanya tiket WARGA"
        string status "BARU | DIPROSES | SELESAI | DITOLAK"
        string kategoriAi
        string prioritasAi
        float confidenceKategori
        float confidencePrioritas
        string kategoriFinal
        string prioritasFinal
        string modelVersion
        boolean isReviewed
        datetime createdAt
        datetime updatedAt
        datetime startedAt
        datetime resolvedAt
        datetime rejectedAt
        string createdById FK "null untuk tiket WARGA"
        string updatedById FK
    }

    TicketEvent {
        string id PK
        string ticketId FK
        string actorId FK
        string tipe "DIBUAT | REVIEW | KOREKSI | STATUS | CATATAN"
        string nilaiLama
        string nilaiBaru
        string catatan
        string metadata "JSON string"
        datetime createdAt
    }

    PredictionLog {
        string id PK
        string ticketId FK "opsional untuk analisis tanpa tiket"
        string inputTeks
        string outputJson
        string kategoriLabel
        float kategoriConfidence
        string prioritasLabel
        float prioritasConfidence
        string probabilitasKategori "JSON string"
        string probabilitasPrioritas "JSON string"
        string modelVersion
        float latencyMs
        boolean isMock
        string errorCode
        string errorMessage
        datetime createdAt
    }

    Correction {
        string id PK
        string ticketId FK
        string actorId FK
        string field "kategori | prioritas"
        string nilaiAi
        string nilaiFinal
        string alasan
        datetime createdAt
    }

    Setting {
        string id PK
        string key UK
        string value
        string deskripsi
        datetime createdAt
        datetime updatedAt
        string updatedById FK
    }
```

---

## 2. Peran tabel

| Tabel | Fungsi | Catatan |
|---|---|---|
| `User` | Akun admin dan aktor audit. | `passwordHash` diisi bcrypt; hanya peran `admin` yang login. Warga tidak memiliki baris `User`. |
| `Ticket` | Data utama tiket dan snapshot hasil AI. | `kategoriAi`/`prioritasAi` tidak pernah ditimpa saat koreksi; nilai final terpisah. |
| `TicketEvent` | Audit log append-only. | Mencatat pembuatan, review, koreksi, dan perubahan status. |
| `PredictionLog` | Log setiap panggilan prediksi. | Menyimpan input, output lengkap (JSON), probabilitas, latensi, versi model, dan `isMock`. |
| `Correction` | Data koreksi untuk pelatihan ulang. | Satu baris per field yang dikoreksi, menyimpan nilai AI dan nilai final. |
| `Setting` | Konfigurasi yang dapat diubah admin. | Seed mengisi `confidenceThreshold`, `riskPatternHint`, dan `priorityDisclaimer`. |

### Semantik nilai sementara

Sesuai `docs/architecture/asumsi.md` A-17, `kategoriFinal` dan `prioritasFinal` diisi dari
hasil AI saat tiket dibuat sebagai **nilai sementara**, dengan `isReviewed=false`.
Nilai tersebut belum dianggap keputusan manusia. Bila AI gagal, kedua field tetap `null`
dan tiket masuk antrean klasifikasi manual.

---

## 3. Indeks untuk filter dan daftar

| Tabel | Indeks | Alasan |
|---|---|---|
| `Ticket` | `status`, `kategoriFinal`, `prioritasFinal`, `moda`, `sumber`, `createdAt` | Filter daftar tiket, sumber, dan urutan tanggal. |
| `Ticket` | `(sumber, createdAt)` | Antrean tiket warga terbaru. |
| `Ticket` | `isReviewed`, `(status, isReviewed)` | Badge "Perlu Review" = `status=BARU AND isReviewed=false`. |
| `Ticket` | `(kategoriFinal, createdAt)`, `(prioritasFinal, createdAt)` | Agregasi dashboard/laporan per kategori/prioritas dan waktu. |
| `TicketEvent` | `(ticketId, createdAt)`, `actorId`, `tipe` | Timeline detail tiket dan audit aktor. |
| `PredictionLog` | `(ticketId, createdAt)`, `createdAt`, `isMock`, `modelVersion` | Audit prediksi, analisis latensi/mock, dan perbandingan versi. |
| `Correction` | `(ticketId, createdAt)`, `field`, `actorId` | Rekap koreksi dan data pelatihan ulang. |
| `User` | `(peran, isActive)`, `createdAt` | Manajemen pengguna. |

`kode`, `email`, dan `Setting.key` memakai `@unique` sehingga otomatis terindeks.

---

## 4. Seed demo

`web/prisma/seed.ts` membuat ulang data demo secara idempoten:

- **50 tiket** fiktif berbahasa Indonesia dengan moda `PESAWAT`, `KERETA`, `BUS`, dan `ANGKOT`.
- Status tersebar: `BARU`, `DIPROSES`, `SELESAI`, dan `DITOLAK`.
- 3 tiket dengan `PredictionLog` berisi `errorCode=AI_UNAVAILABLE` (simulasi klasifikasi manual).
- Beberapa koreksi admin, termasuk pola rawan yang terdokumentasi:
  "bagasi rusak", "proses boarding lambat", dan "penolakan penumpang".
- **12 tiket warga fiktif** dengan `sumber=WARGA`, `createdById=null`, nama/kontak fiktif, dan
  `trackingToken` acak untuk demo cek status.
- 1 akun demo: `admin@demo.local` / `Admin#2026`.
- 3 `Setting`: ambang confidence `0.70`, hint pola rawan aktif, dan disclaimer prioritas.

Semua nama, teks, dan identitas pada seed bersifat fiktif. Tanggal dibuat relatif terhadap
waktu seed agar dashboard demo selalu memiliki data terbaru. Nilai confidence dan `latencyMs`
pada `PredictionLog` seed juga **angka demo sintetis**, bukan hasil pengukuran performa model;
angka latensi resmi ada di `docs/architecture/asumsi.md` Bagian 4.6.

---

## 5. Perintah

Dari folder `web/`:

```bash
npm install
npx prisma migrate dev --name init
npx prisma db seed
```

Migrasi tersimpan di `web/prisma/migrations/`. Database `dev.db` tidak di-commit karena
sudah tercakup `.gitignore`.
