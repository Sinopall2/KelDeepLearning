import { KATEGORI_LABELS, PRIORITAS_LABELS } from "@/types/ai";

export { KATEGORI_LABELS, PRIORITAS_LABELS };

export const STATUS_LABELS = ["BARU", "DIPROSES", "SELESAI", "DITOLAK"] as const;
export const MODA_LABELS = ["PESAWAT", "KERETA", "BUS", "ANGKOT", "KAPAL", "LAINNYA"] as const;
export const SORT_LABELS = ["terbaru", "terlama", "diperbarui"] as const;

export type Kategori = (typeof KATEGORI_LABELS)[number];
export type Prioritas = (typeof PRIORITAS_LABELS)[number];
export type Status = (typeof STATUS_LABELS)[number];
export type Moda = (typeof MODA_LABELS)[number];
export type SortKey = (typeof SORT_LABELS)[number];
export const SUMBER_LABELS = ["WARGA", "PETUGAS", "ADMIN"] as const;
export type Sumber = (typeof SUMBER_LABELS)[number];
export const SUMBER_TAMPILAN: Record<Sumber, string> = {
  WARGA: "Portal Warga",
  PETUGAS: "Petugas",
  ADMIN: "Admin",
};

export const STATUS_TAMPILAN: Record<Status, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

export const KATEGORI_TAMPILAN: Record<Kategori, string> = {
  FASILITAS: "Fasilitas",
  INFORMASI_LAYANAN: "Informasi Layanan",
  KEAMANAN: "Keamanan",
  KENYAMANAN: "Kenyamanan",
  KETEPATAN_WAKTU: "Ketepatan Waktu",
  PELAYANAN_PETUGAS: "Pelayanan Petugas",
};

export const PRIORITAS_TAMPILAN: Record<Prioritas, string> = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const MODA_TAMPILAN: Record<Moda, string> = {
  PESAWAT: "Pesawat",
  KERETA: "Kereta",
  BUS: "Bus",
  ANGKOT: "Angkot",
  KAPAL: "Kapal",
  LAINNYA: "Lainnya",
};

export function isStatus(value: string): value is Status {
  return (STATUS_LABELS as readonly string[]).includes(value);
}

export function isKategori(value: string): value is Kategori {
  return (KATEGORI_LABELS as readonly string[]).includes(value);
}

export function isPrioritas(value: string): value is Prioritas {
  return (PRIORITAS_LABELS as readonly string[]).includes(value);
}

export function isModa(value: string): value is Moda {
  return (MODA_LABELS as readonly string[]).includes(value);
}

export function isSortKey(value: string): value is SortKey {
  return (SORT_LABELS as readonly string[]).includes(value);
}

export function isSumber(value: string): value is Sumber {
  return (SUMBER_LABELS as readonly string[]).includes(value);
}

export function stripLegacyComplaintMetadata(teks: string): string {
  return teks
    .replace(/^\[Lokasi:\s*[^\]]+\]\s*/i, "")
    .replace(/^\[Kategori:\s*[^\]]+\]\s*/i, "")
    .trimStart();
}

export interface CitizenReportMetadata {
  lokasi: string | null;
  kategoriWarga: Kategori | null;
}

export function parseCitizenReportMetadata(
  value: string | null | undefined,
): CitizenReportMetadata {
  if (!value) {
    return { lokasi: null, kategoriWarga: null };
  }
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null) {
      return { lokasi: null, kategoriWarga: null };
    }
    const metadata = parsed as Record<string, unknown>;
    return {
      lokasi: typeof metadata.lokasi === "string" ? metadata.lokasi : null,
      kategoriWarga:
        typeof metadata.kategoriWarga === "string" && isKategori(metadata.kategoriWarga)
          ? metadata.kategoriWarga
          : null,
    };
  } catch {
    return { lokasi: null, kategoriWarga: null };
  }
}

/** Token warna badge kategori (lihat docs/design/design_tokens.md). */
export const KATEGORI_TONE: Record<Kategori, string> = {
  FASILITAS: "bg-category-fasilitas-soft text-category-fasilitas",
  INFORMASI_LAYANAN: "bg-category-informasi-soft text-category-informasi",
  KEAMANAN: "bg-category-keamanan-soft text-category-keamanan",
  KENYAMANAN: "bg-category-kenyamanan-soft text-category-kenyamanan",
  KETEPATAN_WAKTU: "bg-category-ketepatan-soft text-category-ketepatan",
  PELAYANAN_PETUGAS: "bg-category-pelayanan-soft text-category-pelayanan",
};

export const PRIORITAS_TONE: Record<Prioritas, string> = {
  HIGH: "bg-priority-high-soft text-priority-high",
  MEDIUM: "bg-priority-medium-soft text-priority-medium",
  LOW: "bg-priority-low-soft text-priority-low",
};

export const STATUS_TONE: Record<Status, string> = {
  BARU: "bg-status-baru-soft text-status-baru",
  DIPROSES: "bg-status-diproses-soft text-status-diproses",
  SELESAI: "bg-status-selesai-soft text-status-selesai",
  DITOLAK: "bg-status-ditolak-soft text-status-ditolak",
};

export const REVIEW_TONE = "bg-status-review-soft text-status-review";

const WIB_TIME_ZONE = "Asia/Jakarta";

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatDateTimeWib(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: WIB_TIME_ZONE,
  })
    .format(toDate(value))
    .replace(/\./g, ":");
}

export function formatDateTimeShortWib(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: WIB_TIME_ZONE,
  })
    .format(toDate(value))
    .replace(/\./g, ":");
}

export function formatDateWib(value: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: WIB_TIME_ZONE,
  }).format(toDate(value));
}

export function formatLatency(latencyMs: number | null | undefined): string {
  if (latencyMs === null || latencyMs === undefined || !Number.isFinite(latencyMs)) {
    return "—";
  }
  if (latencyMs >= 1000) {
    return `${(latencyMs / 1000).toFixed(2).replace(".", ",")} dtk`;
  }
  return `${Math.round(latencyMs)} ms`;
}

export function toIso(value: Date | string): string {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

/** Tanggal kunci WIB berbentuk YYYYMMDD untuk kode tiket. */
export function formatDateKeyWib(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}`;
}

/** Frasa rawan salah klasifikasi dari docs/architecture/asumsi.md (A-08). */
const RISK_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: "bagasi rusak", pattern: /bagasi[^.!?\n]{0,40}rusak/i },
  { label: "proses boarding lambat", pattern: /boarding[^.!?\n]{0,40}lambat/i },
  { label: "penolakan penumpang", pattern: /(menolak|penolakan)[^.!?\n]{0,40}penumpang/i },
];

export function detectRiskPattern(teks: string): string | null {
  for (const item of RISK_PATTERNS) {
    if (item.pattern.test(teks)) {
      return item.label;
    }
  }
  return null;
}

export interface TicketListFilters {
  q: string;
  status: string;
  kategori: string;
  prioritas: string;
  moda: string;
  sumber: string;
  dari: string;
  sampai: string;
  review: string;
  sort: SortKey;
  page: number;
  perPage: number;
}

export interface TicketListItem {
  id: string;
  kode: string;
  teks: string;
  moda: string | null;
  sumber: string;
  pelaporNama: string | null;
  status: string;
  kategoriAi: string | null;
  kategoriFinal: string | null;
  prioritasAi: string | null;
  prioritasFinal: string | null;
  confidenceKategori: number | null;
  confidencePrioritas: number | null;
  isReviewed: boolean;
  createdAt: string;
  updatedAt: string;
}
