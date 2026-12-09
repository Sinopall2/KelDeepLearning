# Komponen UI Utama

Spesifikasi komponen sebelum implementasi. Tujuan: konsistensi visual, aksesibilitas, dan
pemisahan tanggung jawab (presentasional vs logika). Nama file mengikuti struktur Fase 3.

```
web/src/components/
├── layout/     AppShell, Sidebar, Topbar, PageHeader, Breadcrumbs, AIStatusIndicator
├── ui/         Button, Badge, Card, FormField, Input, Select, Textarea,
│               EmptyState, Skeleton, Modal, ConfirmDialog, Toast, Pagination
├── ai/         AIResultPanel, CategoryBadge, PriorityBadge, ConfidenceBar,
│               ProbabilityList, ReviewAlert, RiskPatternHint, MockModeBanner,
│               AIUnavailableBanner
├── tickets/    TicketTable, TicketCard, FilterBar, StatusBadge, ReviewBadge,
│               CorrectionForm, StatusAction, NoteEditor, TicketTimeline
└── charts/     ChartCard, CategoryDistributionChart, PriorityChart,
                TrendChart, ModelComparisonChart
```

Aturan umum:

- Komponen presentasional menerima data via props; tidak memanggil API langsung.
- Semua teks UI berbahasa Indonesia dan dapat diubah tanpa menyentuh logika.
- Warna hanya dari token (`bg-category-...`, `text-status-...`); tanpa hex langsung.
- Status/prioritas selalu menampilkan teks; warna adalah penguat, bukan satu-satunya penanda.
- Gunakan `forwardRef` untuk kontrol form agar bisa difokuskan.

---

## 1. Layout

### `AppShell`

| Hal | Ketentuan |
|---|---|
| Props | `children`, `user: { nama, peran }`, `aiStatus: "online" \| "offline" \| "mock"` |
| Struktur | Sidebar (≥lg) + Topbar + `<main>` |
| Mobile | Sidebar menjadi drawer; tombol `≡` dengan `aria-expanded`, `aria-controls` |
| Skip link | "Lewati ke konten" sebagai elemen fokus pertama |

### `Sidebar`

- Menu: Dashboard, Tiket, Analisis, Laporan, Pengaturan (admin).
- Item aktif: latar `brand-50`, teks `brand-700`, indikator batang kiri.
- `aria-current="page"` pada item aktif.
- Bagian bawah: nama pengguna + peran + tombol "Keluar".
- Label ikon selalu disertai teks (bukan ikon saja).

### `Topbar`

- Kiri: tombol drawer (mobile) + breadcrumb/judul ringkas.
- Kanan: `AIStatusIndicator` + menu pengguna.
- Sticky, latar `surface`, border bawah `line`.

### `AIStatusIndicator`

| Status | Tampilan | Interaksi |
|---|---|---|
| `online` | `{● AI aktif}` hijau + tooltip versi model | Klik → popover status + device |
| `offline` | `{● AI tidak tersedia}` merah | Klik → petunjuk + "Coba lagi" |
| `mock` | `{● MODE DEMO}` amber | Klik → penjelasan mock |

- `role="status"` + `aria-live="polite"` saat status berubah.
- Jangan memakai warna saja; sertakan ikon dan teks.

### `PageHeader`

- `title` (wajib), `description?`, `actions?`, `backHref?`.
- `<h1>` tunggal per halaman; aksi di kanan (desktop) / bawah (mobile).

---

## 2. Dasar

### `Button`

| Varian | Kelas inti | Pemakaian |
|---|---|---|
| `primary` | `bg-brand-700 text-white hover:bg-brand-600` | Aksi utama (simpan, analisis) |
| `secondary` | `border border-line bg-surface hover:bg-surface-muted` | Aksi sekunder |
| `ghost` | `hover:bg-surface-muted` | Aksi dalam tabel |
| `danger` | `bg-feedback-danger text-white` | Tolak/hapus (dengan konfirmasi) |

- Ukuran: `sm` (32 px), `md` (40 px), `lg` (44 px, mobile).
- State: default, hover, active, focus-visible (`shadow-focus`), disabled, loading.
- Loading: spinner + teks tetap terlihat; `aria-busy="true"`; cegah klik ganda.
- Minimal area sentuh 44×44 px di mobile.
- Ikon opsional di kiri/kanan dengan `aria-hidden`; teks wajib kecuali tombol ikon
  yang memiliki `aria-label`.

### `Badge`

- Base: `inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium`.
- Selalu berisi teks; opsional ikon.
- Jangan memakai badge untuk kalimat panjang; gunakan callout.

### `Card` / `Panel`

- `bg-surface border border-line rounded-lg shadow-sm`.
- Header opsional dengan `<h2>`, aksi kanan.
- Padding 16 px (mobile) / 24 px (desktop).
- Kartu yang dapat diklik memakai `<a>`/`<button>` nyata, bukan `div onClick`.

### `FormField`

- Membungkus label + kontrol + pesan bantuan + error.
- `label` wajib, `htmlFor` unik; error `aria-describedby` dan `aria-invalid`.
- Pesan bantuan di atas/bawah kontrol dengan `text-caption text-ink-muted`.
- Error: teks `text-feedback-danger` + ikon; bukan hanya border merah.

### `Input`, `Select`, `Textarea`

- Tinggi minimum 40 px (44 px mobile).
- Border `line`; fokus `border-brand-600` + `shadow-focus`.
- `Textarea` teks keluhan: hitungan karakter `0/2000`, `maxLength=2000`,
  `aria-describedby` untuk hitungan dan bantuan.
- `Select` memakai opsi berbahasa Indonesia; nilai enum disimpan di `value`.

### `Modal` / `ConfirmDialog`

- `role="dialog" aria-modal="true"`, judul terhubung `aria-labelledby`.
- Fokus masuk ke elemen pertama; fokus terkunci; `Esc` menutup; klik overlay menutup
  (kecuali konfirmasi destruktif).
- `ConfirmDialog` untuk aksi final (tolak tiket, ubah status) dengan teks konsekuensi jelas.
- Tombol destruktif tidak otomatis fokus; fokus awal pada "Batal".

### `Toast`

- `role="status"` (sukses/info) atau `role="alert"` (error).
- Durasi 4–6 detik; dapat ditutup; tidak menutupi tombol aksi.
- Pesan singkat + opsional tautan tindakan.

### `EmptyState`

- Props: `icon?`, `title`, `description`, `action?`.
- Nada membantu, bukan menyalahkan: "Belum ada tiket pada rentang ini."

### `Skeleton`

- Meniru layout akhir (tinggi/lebar), animasi `shimmer`.
- `aria-hidden="true"`; container diberi `aria-busy="true"`.

### `Pagination`

- Menampilkan "Menampilkan 1–10 dari 52".
- Tombol sebelumnya/berikutnya + nomor halaman; halaman aktif `aria-current="page"`.
- URL menyimpan `page` dan `perPage`; di mobile nomor dibatasi dengan elipsis.

---

## 3. Komponen AI

### `CategoryBadge`

```ts
type Kategori = "FASILITAS" | "INFORMASI_LAYANAN" | "KEAMANAN"
  | "KENYAMANAN" | "KETEPATAN_WAKTU" | "PELAYANAN_PETUGAS";

interface CategoryBadgeProps {
  kategori: Kategori | null;
  sumber?: "ai" | "manual" | "final";
  size?: "sm" | "md";
}
```

- Peta warna: `fasilitas`, `informasi`, `keamanan`, `kenyamanan`, `ketepatan`, `pelayanan`.
- Label tampilan: ganti `_` dengan spasi (mis. "Informasi Layanan") kecuali di tabel teknis.
- `null` → badge abu-abu "Belum diklasifikasi".
- `sumber="manual"` → tambahkan ikon pensil + teks "manual".

### `PriorityBadge`

```ts
interface PriorityBadgeProps {
  prioritas: "HIGH" | "MEDIUM" | "LOW" | null;
  isSaranAi?: boolean;   // true → tampilkan chip "Saran AI"
  sumber?: "ai" | "final" | "manual";
}
```

- `isSaranAi` default `true` bila nilai berasal dari AI dan belum direview.
- Struktur: `{HIGH} {Saran AI}`; chip "Saran AI" memakai gaya netral (bukan warna prioritas).
- Tooltip: "Prioritas dari AI hanya saran. Petugas menetapkan nilai final."
- Jangan menyebut "akurat"/"pasti".

### `StatusBadge`

- Memetakan `BARU/DIPROSES/SELESAI/DITOLAK` ke `status-baru/diproses/selesai/ditolak`.
- Tidak menampilkan "Perlu Review" di sini; gunakan `ReviewBadge` terpisah.

### `ReviewBadge`

- Muncul bila `status=BARU && !isReviewed` dan ada alasan berisiko.
- Teks: "Perlu Review"; tooltip/alasan: confidence rendah / manual / pola rawan.
- Warna `status-review`.

### `ConfidenceBar`

```ts
interface ConfidenceBarProps {
  value: number;          // 0..1
  label?: string;         // "Kategori" / "Prioritas"
  showValue?: boolean;    // default true
  size?: "sm" | "md";
}
```

- `role="meter"` dengan `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow`,
  `aria-valuetext="Confidence 91 persen"`.
- Warna: `<0.70` danger, `0.70–0.849` warning, `≥0.85` success.
- Angka dua desimal dengan koma ("0,91").
- Selalu ada label teks di samping bar; jangan mengandalkan warna.

### `ProbabilityList`

- Menampilkan semua kelas terurut menurun, bar + persentase.
- Kategori: 6 baris; prioritas: 3 baris.
- Baris tertinggi ditandai ikon centang + teks "prediksi" (bukan "benar").
- Dapat dilipat (`<details>`) agar detail tidak memenuhi layar.
- Nilai < 0,005 ditampilkan "< 0,01".

### `AIResultPanel`

- Menampilkan kategori, prioritas (dengan "Saran AI"), confidence, versi model, latensi.
- Slot `actions` untuk "Buat tiket" atau "Koreksi".
- State: loading (skeleton), sukses, kosong (belum dianalisis), error (banner).
- Bila `isMock` → `MockModeBanner` di atas panel.
- Bila offline → `AIUnavailableBanner` + slot form manual.

### `ReviewAlert`

- Callout dengan `role="status"` (bukan alert kecuali error).
- Judul: "Perlu review" / "Periksa kembali klasifikasi".
- Isi: alasan + ambang aktif + tautan "Koreksi sekarang".
- Varian: `confidence`, `manual`, `risk-pattern`.

### `RiskPatternHint`

- Menampilkan frasa pemicu yang ditandai pada teks (mis. "bagasi rusak").
- Teks: "Pola ini sering salah diklasifikasi oleh model. Periksa kategori."
- Tidak menyebut persentase/angka baru; bila ingin merujuk, gunakan angka evaluasi yang ada.

### `MockModeBanner`

- Amber, persisten di halaman yang menampilkan hasil AI.
- Teks: "MODE DEMO — hasil berasal dari aturan kata kunci, bukan model IndoBERT."
- `role="status"`.

### `AIUnavailableBanner`

- Merah, dengan tombol "Coba lagi".
- Teks: "Layanan AI tidak tersedia. Tiket tetap dapat dibuat dan diklasifikasi manual."
- Tidak memblokir form.

---

## 4. Komponen tiket

### `TicketTable` (desktop)

Kolom: Kode, Keluhan (cuplikan 2 baris), Moda, Kategori final, Prioritas final, Status, Waktu.
- Header sticky; baris hover `bg-surface-muted`.
- Baris memiliki tautan nyata pada kode (bukan seluruh baris `<tr>` saja).
- Cuplikan teks `line-clamp-2`; teks lengkap di `title`/detail.
- `ReviewBadge` di bawah cuplikan bila perlu.
- Kolom prioritas: `PriorityBadge` + chip "Saran AI" bila belum final.

### `TicketCard` (mobile)

- Kode + status di baris atas; cuplikan teks; grid 2 kolom untuk kategori/prioritas; waktu.
- Seluruh kartu adalah tautan; target sentuh ≥ 44 px.

### `FilterBar`

- Komponen: search input, tombol "Filter" (drawer mobile), chip filter aktif, reset.
- State filter disimpan di URL (`useSearchParams`); perubahan memakai `router.replace`.
- `aria-label="Filter tiket"`; chip memiliki tombol hapus berlabel "Hapus filter Status".
- Debounce pencarian 300 ms; tampilkan indikator kecil saat memuat.

### `CorrectionForm`

```ts
interface CorrectionFormProps {
  ticketId: string;
  kategoriAi: Kategori | null;
  prioritasAi: Prioritas | null;
  kategoriFinal: Kategori | null;
  prioritasFinal: Prioritas | null;
  onSaved?: () => void;
}
```

- Dua select + alasan opsional (maks. 500 karakter).
- Menampilkan nilai AI asli di samping input final.
- Peringatan: "Nilai AI tetap disimpan untuk audit dan pelatihan ulang."
- Validasi: kategori/prioritas final wajib salah satu; alasan opsional.
- Setelah simpan: toast sukses + refresh data; `isReviewed` menjadi true.

### `StatusAction`

- Dropdown aksi sesuai transisi valid (`docs/requirements/status_tiket.md`).
- Aksi yang butuh catatan membuka modal; tombol simpan disabled sampai valid.
- Konfirmasi untuk `DITOLAK` dan `SELESAI`.
- Tampilkan konsekuensi: "Tiket DITOLAK tidak dihitung dalam rata-rata penyelesaian."

### `NoteEditor`

- Textarea catatan penanganan; hitungan karakter; simpan eksplisit.
- Catatan muncul di timeline dengan aktor + waktu.

### `TicketTimeline`

- Urutan kronologis (terbaru di atas atau bawah, konsisten).
- Setiap entri: ikon aksi, aktor, waktu, ringkasan; detail nilai lama → baru untuk koreksi.
- `role="list"`; waktu memakai `<time dateTime>`.

---

## 5. Chart

### `ChartCard`

- Judul, deskripsi, slot aksi (mis. unduh), area chart, tabel alternatif (`<details>`).
- Wajib punya ringkasan teks untuk pembaca layar.
- Tinggi tetap (mis. 280 px) agar tidak layout shift.

### `CategoryDistributionChart`

- Donut atau bar horizontal; 6 kategori; warna token kategori.
- Legend dengan label + nilai; tooltip menampilkan jumlah dan persentase.
- Data dari API (nilai final).

### `PriorityChart`

- Bar horizontal HIGH/MEDIUM/LOW; label "Prioritas final".
- Tampilkan catatan kecil: "Nilai final, bukan prediksi mentah."

### `TrendChart`

- Line/area per hari; sumbu X tanggal (format `d MMM`), Y jumlah.
- Tooltip: tanggal lengkap + jumlah.
- Rentang kosong: tampilkan pesan, bukan garis nol yang menyesatkan.

### `ModelComparisonChart`

- Hanya di panel evaluasi. Bar per eksperimen/metrik dari CSV.
- Sumbu Y 0–1 untuk metrik; waktu/ukuran memakai skala terpisah atau tabel.
- Catatan Skenario A sintetis selalu terlihat.

---

## 6. Matriks state komponen kunci

| Komponen | Loading | Empty | Error | Offline/Mock |
|---|---|---|---|---|
| Dashboard | Skeleton kartu/chart | "Belum ada data" | Kartu error + retry | Banner AI |
| TicketTable | Skeleton baris | EmptyState + reset | EmptyState error | — |
| AIResultPanel | Skeleton + "Menganalisis…" | "Belum dianalisis" | Pesan + retry | Banner manual/mock |
| CorrectionForm | Tombol loading | — | Error field + toast | Nilai AI kosong → manual |
| Laporan | Skeleton | "Tidak ada tiket pada periode" | Kartu error | Panel evaluasi tetap tampil |
| Charts | Skeleton | Pesan kosong | Pesan + retry | — |

---

## 7. Checklist aksesibilitas per komponen

- [ ] Semua kontrol form punya label yang terhubung.
- [ ] Error diumumkan (`role="alert"`/`aria-live`) dan terhubung ke field.
- [ ] Fokus terlihat (`shadow-focus`) dan urutan tab logis.
- [ ] Modal mengunci fokus dan dapat ditutup `Esc`.
- [ ] Status tidak hanya warna; ada teks/ikon.
- [ ] Bar confidence memakai `role="meter"` + nilai teks.
- [ ] Grafik punya ringkasan teks/tabel alternatif.
- [ ] Tombol ikon punya `aria-label`.
- [ ] Animasi menghormati `prefers-reduced-motion`.
- [ ] Target sentuh ≥ 44×44 px di mobile.
