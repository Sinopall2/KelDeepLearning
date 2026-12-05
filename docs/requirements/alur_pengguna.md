# Alur Pengguna

Diagram di bawah memakai Mermaid. Alur utama: **buat tiket → AI klasifikasi → review petugas →
penanganan → selesai/ditolak**. Semua istilah UI berbahasa Indonesia.

---

## 1. Peta navigasi

```mermaid
flowchart LR
    L["/login"] --> D["/dashboard"]
    D --> T["/tickets"]
    D --> A["/analisis"]
    D --> R["/laporan"]
    T --> TD["/tickets/[id]"]
    A -->|"Buat tiket dari analisis"| TN["/tickets/baru"]
    T -->|"Tombol Buat Tiket"| TN
    TN --> TD
    R -->|"Panel Evaluasi Model"| R
    D --> S["/pengaturan (admin)"]
```

---

## 2. Alur utama pembuatan dan penanganan tiket

```mermaid
flowchart TD
    START(["Petugas login"]) --> DASH["Dashboard"]
    DASH --> PILIH{"Sumber tiket?"}
    PILIH -->|"Keluhan masuk"| FORM["Form buat tiket<br/>(teks + moda opsional)"]
    PILIH -->|"Coba dulu"| ANALISIS["Halaman Analisis Pesan AI"]
    ANALISIS -->|"Buat tiket dari analisis"| FORM

    FORM --> VALID{"Validasi input<br/>(Zod)"}
    VALID -->|"Tidak valid"| FORM
    VALID -->|"Valid"| SIMPAN["Simpan tiket<br/>(status BARU)"]
    SIMPAN --> AI{"Service AI tersedia?"}

    AI -->|"Ya"| PRED["POST /predict<br/>kategori + prioritas + confidence"]
    AI -->|"Tidak / timeout"| MANUAL["Tiket tanpa prediksi<br/>penanda: manual"]
    PRED --> SIMPAN2["Simpan hasil AI<br/>+ PredictionLog"]
    MANUAL --> SIMPAN2

    SIMPAN2 --> CEK{"Kategori confidence<br/>&lt; 0,70?"}
    CEK -->|"Ya"| REVIEW["isReviewed = false<br/>badge: Perlu Review"]
    CEK -->|"Tidak"| READY["isReviewed = false<br/>menunggu review rutin"]
    REVIEW --> ANTREAN["Antrean tiket"]
    READY --> ANTREAN

    ANTREAN --> DETAIL["Petugas buka detail tiket"]
    DETAIL --> PERIKSA["Periksa teks,<br/>hasil AI, confidence,<br/>hint pola rawan"]
    PERIKSA --> KOREKSI{"Kategori/prioritas<br/>perlu dikoreksi?"}
    KOREKSI -->|"Ya"| FORM2["Ubah kategori/prioritas final<br/>+ alasan (opsional)"]
    KOREKSI -->|"Tidak"| SETUJU["Setujui nilai AI"]
    FORM2 --> LOG["Simpan Correction<br/>+ TicketEvent<br/>isReviewed = true"]
    SETUJU --> LOG

    LOG --> PROSES["Ubah status: DIPROSES<br/>+ catatan penanganan"]
    PROSES --> HASIL{"Hasil penanganan?"}
    HASIL -->|"Tuntas"| SELESAI["Status SELESAI<br/>+ catatan wajib"]
    HASIL -->|"Tidak dapat ditindak"| TOLAK["Status DITOLAK<br/>+ alasan wajib"]
    SELESAI --> METRIK["Masuk metrik<br/>waktu penyelesaian"]
    TOLAK --> ARSIP["Tidak masuk rata-rata<br/>waktu penyelesaian"]
```

---

## 3. Alur analisis mandiri (tanpa menyimpan tiket)

```mermaid
sequenceDiagram
    actor P as Petugas
    participant W as Web (Next.js)
    participant API as /api/ai/analyze
    participant ML as ml-service
    participant DB as Database

    P->>W: Buka /analisis
    P->>W: Ketik/klik contoh keluhan
    P->>W: Klik "Analisis"
    W->>API: POST { text, transport_mode? }
    API->>ML: POST /predict (timeout 8 dtk, retry 1x)
    alt Model tersedia
        ML-->>API: kategori, prioritas, probabilities, model_version, latency_ms
        API->>DB: Simpan PredictionLog
        API-->>W: 200 hasil prediksi
        W-->>P: Tampilkan badge, bar confidence, catatan keterbatasan
    else Model/service gagal
        ML--xAPI: timeout / error
        API-->>W: 503 { code: "AI_UNAVAILABLE" }
        W-->>P: Banner "AI tidak tersedia" + opsi isi manual
    end
    opt Pengguna ingin menyimpan
        P->>W: Klik "Buat tiket dari analisis ini"
        W->>W: Buka form tiket dengan teks + hasil terisi
    end
```

---

## 4. Alur fallback saat AI tidak tersedia

```mermaid
flowchart TD
    MULAI(["Petugas membuat tiket"]) --> PANGGIL["Web memanggil ml-service"]
    PANGGIL --> STATUS{"Respons?"}
    STATUS -->|"200"| SUKSES["Simpan prediksi asli<br/>isMock = false"]
    STATUS -->|"Timeout / 5xx / koneksi gagal"| RETRY["Retry 1x"]
    RETRY --> STATUS2{"Berhasil?"}
    STATUS2 -->|"Ya"| SUKSES
    STATUS2 -->|"Tidak"| GAGAL["Tiket tetap disimpan<br/>kategori/prioritas = null<br/>status BARU, manual"]
    GAGAL --> UI["Detail tiket:<br/>- banner AI tidak tersedia<br/>- form kategori/prioritas manual<br/>- tombol Coba lagi"]
    UI --> LANJUT["Petugas mengisi manual<br/>lalu menangani seperti biasa"]

    subgraph "Model tidak ada saat startup"
        M1["ml-service start"] --> M2{"Folder model lengkap?"}
        M2 -->|"Tidak"| M3["Aktifkan mock predictor<br/>is_mock = true"]
        M2 -->|"Ya"| M4["Muat model sekali (singleton)"]
        M3 --> M5["UI: lencana MODE DEMO<br/>semua hasil ditandai"]
    end
```

---

## 5. Alur review dan koreksi (detail)

```mermaid
flowchart LR
    T["Tiket BARU<br/>isReviewed = false"] --> B{"Perlu review?"}
    B -->|"Confidence &lt; 0,70"| R1["Badge: Perlu Review<br/>alasan: confidence rendah"]
    B -->|"Pola rawan"| R2["Badge: Perlu Review<br/>+ hint frasa pemicu"]
    B -->|"AI mati"| R3["Badge: Perlu Review<br/>alasan: klasifikasi manual"]
    B -->|"Confidence tinggi"| R4["Review rutin"]
    R1 --> C["Petugas memeriksa"]
    R2 --> C
    R3 --> C
    R4 --> C
    C --> K{"Setuju dengan AI?"}
    K -->|"Ya"| F["Simpan persetujuan<br/>isReviewed = true"]
    K -->|"Tidak"| G["Isi kategori/prioritas final<br/>+ alasan"]
    G --> H["Correction + TicketEvent<br/>isReviewed = true"]
    F --> I["Status DIPROSES"]
    H --> I
```

---

## 6. Alur data prediksi ke laporan

```mermaid
flowchart LR
    AI["Prediksi AI<br/>(kategoriAi, prioritasAi,<br/>confidence, modelVersion)"] --> TIKET["Ticket"]
    TIKET --> FINAL["Nilai final petugas<br/>(kategoriFinal, prioritasFinal)"]
    FINAL --> DASH["Dashboard"]
    FINAL --> LAP["Laporan periodik"]
    TIKET --> KOR["Correction<br/>(AI vs final)"]
    KOR --> KUAL["Metrik kualitas proxy:<br/>jumlah & persentase koreksi"]
    KUAL --> LAP
    EVAL["docs/evaluation/<br/>tabel_perbandingan_model.csv"] --> PANEL["Panel Evaluasi Model<br/>(statis, read-only)"]
    PANEL --> LAP
```

Catatan:

- Dashboard dan laporan **selalu** memakai nilai final, bukan nilai AI mentah.
- Panel evaluasi memakai angka Tahap 4 dan tidak dipengaruhi data produksi.
- Skor 1.0 Skenario A ditampilkan dengan catatan "data sintetis".

---

## 7. Alur login dan sesi

```mermaid
sequenceDiagram
    actor P as Pengguna
    participant W as Web
    participant Auth as Auth.js
    participant DB as Database

    P->>W: Buka halaman terproteksi
    W->>Auth: Cek sesi
    alt Belum login
        Auth-->>W: Tidak ada sesi
        W-->>P: Redirect /login?next=/tickets
        P->>W: Kirim email + password
        W->>Auth: Verifikasi credentials
        Auth->>DB: Cari user + cocokkan hash
        alt Valid
            Auth-->>W: Buat sesi (cookie HttpOnly)
            W-->>P: Redirect ke next / dashboard
        else Tidak valid
            Auth-->>W: Gagal
            W-->>P: Pesan "Email atau password salah"
        end
    else Sudah login
        Auth-->>W: Sesi valid (peran)
        W-->>P: Tampilkan halaman
    end
```
