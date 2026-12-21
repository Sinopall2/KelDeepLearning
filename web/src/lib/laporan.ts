import { promises as fs } from "fs";
import path from "path";

import { prisma } from "@/lib/db";
import {
  isKategori,
  isPrioritas,
  KATEGORI_LABELS,
  KATEGORI_TAMPILAN,
  MODA_TAMPILAN,
  PRIORITAS_TAMPILAN,
  type Kategori,
  type Moda,
  type Prioritas,
} from "@/types/ticket";

const WIB_TIME_ZONE = "Asia/Jakarta";

export interface LaporanSummary {
  dari: string;
  sampai: string;
  total: number;
  selesai: number;
  ditolak: number;
  rataRataWaktuPenyelesaianMenit: number | null;
  medianWaktuPenyelesaianMenit: number | null;
}

export interface VolumeItem {
  key: string;
  nama: string;
  total: number;
}

export interface LaporanVolume {
  kategori: VolumeItem[];
  prioritas: VolumeItem[];
  moda: VolumeItem[];
}

export interface LaporanKualitas {
  total: number;
  direview: number;
  direviewPersen: number | null;
  koreksiKategori: number;
  koreksiPrioritas: number;
}

export interface EvaluasiModelRow {
  eksperimen: string;
  idEksperimen: string;
  model: string;
  accuracy: number | null;
  precisionMacro: number | null;
  recallMacro: number | null;
  f1Macro: number | null;
  precisionWeighted: number | null;
  recallWeighted: number | null;
  f1Weighted: number | null;
  inferenceTimeSec: number | null;
  modelSizeMb: number | null;
}

export interface EvaluasiModel {
  rows: EvaluasiModelRow[];
  catatan: string;
}

interface WibDayRange {
  start: Date;
  end: Date;
}

/** Validasi rentang tanggal berformat YYYY-MM-DD dan batasi ke zona waktu Asia/Jakarta. */
function resolveWibDayRange(dari: string, sampai: string): WibDayRange | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dari) || !/^\d{4}-\d{2}-\d{2}$/.test(sampai)) {
    return null;
  }
  const start = new Date(`${dari}T00:00:00+07:00`);
  const end = new Date(`${sampai}T23:59:59.999+07:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }
  return { start, end };
}

function medianOf(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

export async function getLaporanSummary(dari: string, sampai: string): Promise<LaporanSummary> {
  const range = resolveWibDayRange(dari, sampai);

  const empty: LaporanSummary = {
    dari,
    sampai,
    total: 0,
    selesai: 0,
    ditolak: 0,
    rataRataWaktuPenyelesaianMenit: null,
    medianWaktuPenyelesaianMenit: null,
  };
  if (!range) {
    return empty;
  }

  const createdFilter = { gte: range.start, lte: range.end };
  const [total, selesai, ditolak, resolvedTickets] = await Promise.all([
    prisma.ticket.count({ where: { createdAt: createdFilter } }),
    prisma.ticket.count({ where: { createdAt: createdFilter, status: "SELESAI" } }),
    prisma.ticket.count({ where: { createdAt: createdFilter, status: "DITOLAK" } }),
    prisma.ticket.findMany({
      where: { createdAt: createdFilter, status: "SELESAI", resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    }),
  ]);

  const durations = resolvedTickets
    .map((ticket) => {
      const resolvedAt = ticket.resolvedAt?.getTime();
      if (resolvedAt === undefined) {
        return null;
      }
      return (resolvedAt - ticket.createdAt.getTime()) / (60 * 1000);
    })
    .filter((value): value is number => value !== null && Number.isFinite(value));

  const rataRata =
    durations.length > 0 ? durations.reduce((sum, value) => sum + value, 0) / durations.length : null;

  return {
    dari,
    sampai,
    total,
    selesai,
    ditolak,
    rataRataWaktuPenyelesaianMenit: rataRata === null ? null : Number(rataRata.toFixed(2)),
    medianWaktuPenyelesaianMenit: medianOf(durations),
  };
}

export async function getLaporanVolume(dari: string, sampai: string): Promise<LaporanVolume> {
  const range = resolveWibDayRange(dari, sampai);
  const tickets = range
    ? await prisma.ticket.findMany({
        where: { createdAt: { gte: range.start, lte: range.end } },
        select: {
          kategoriFinal: true,
          kategoriAi: true,
          prioritasFinal: true,
          prioritasAi: true,
          moda: true,
        },
      })
    : [];

  const kategoriTotals = new Map<string, number>();
  const prioritasTotals = new Map<string, number>();
  const modaTotals = new Map<string, number>();

  for (const ticket of tickets) {
    const kategori = ticket.kategoriFinal ?? ticket.kategoriAi;
    if (kategori && isKategori(kategori)) {
      kategoriTotals.set(kategori, (kategoriTotals.get(kategori) ?? 0) + 1);
    }
    const prioritas = ticket.prioritasFinal ?? ticket.prioritasAi;
    if (prioritas && isPrioritas(prioritas)) {
      prioritasTotals.set(prioritas, (prioritasTotals.get(prioritas) ?? 0) + 1);
    }
    if (ticket.moda) {
      modaTotals.set(ticket.moda, (modaTotals.get(ticket.moda) ?? 0) + 1);
    }
  }

  const kategori: VolumeItem[] = KATEGORI_LABELS.map((key) => ({
    key,
    nama: KATEGORI_TAMPILAN[key as Kategori],
    total: kategoriTotals.get(key) ?? 0,
  }));

  const prioritas: VolumeItem[] = (["HIGH", "MEDIUM", "LOW"] as Prioritas[]).map((key) => ({
    key,
    nama: PRIORITAS_TAMPILAN[key],
    total: prioritasTotals.get(key) ?? 0,
  }));

  const moda: VolumeItem[] = Array.from(modaTotals.entries())
    .map(([key, total]) => ({ key, nama: MODA_TAMPILAN[key as Moda] ?? key, total }))
    .sort((a, b) => b.total - a.total);

  return { kategori, prioritas, moda };
}

export async function getLaporanKualitas(): Promise<LaporanKualitas> {
  const [total, direview, koreksiKategori, koreksiPrioritas] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { isReviewed: true } }),
    prisma.correction.count({ where: { field: "kategori" } }),
    prisma.correction.count({ where: { field: "prioritas" } }),
  ]);

  const direviewPersen =
    total > 0 && direview > 0 ? Number(((direview / total) * 100).toFixed(1)) : null;

  return { total, direview, direviewPersen, koreksiKategori, koreksiPrioritas };
}

// Salinan di web/src/data didahulukan agar ikut ter-bundle saat Root Directory
// Vercel = web (folder docs/ berada di luar web/). Sumber aslinya tetap
// docs/evaluation/tables/; salin ulang bila tabel evaluasi diperbarui.
const EVALUASI_PATHS = [
  path.resolve(process.cwd(), "src/data/tabel_perbandingan_model.csv"),
  path.resolve(process.cwd(), "docs/evaluation/tables/tabel_perbandingan_model.csv"),
  path.resolve(process.cwd(), "..", "docs/evaluation/tables/tabel_perbandingan_model.csv"),
];

const EVALUASI_CATATAN =
  "Skor 1,0 pada Skenario A berasal dari data sintetis, bukan ukuran kemampuan model pada keluhan nyata. " +
  "Prioritas model hanya bersifat saran (F1-Macro ≈ 0,48); angka lengkap ada di dokumen evaluasi.";

function toNumber(value: string | undefined): number | null {
  if (!value) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function getEvaluasiModel(): Promise<EvaluasiModel> {
  for (const filePath of EVALUASI_PATHS) {
    try {
      const content = await fs.readFile(filePath, "utf-8");
      const lines = content
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const rows: EvaluasiModelRow[] = [];
      let isHeader = true;
      for (const line of lines) {
        const cells = line.split(",").map((cell) => cell.trim());
        if (isHeader) {
          isHeader = false;
          continue;
        }
        if (!cells[0]?.startsWith("Skenario")) {
          continue;
        }
        rows.push({
          eksperimen: cells[0] ?? "",
          idEksperimen: cells[1] ?? "",
          model: cells[2] ?? "",
          accuracy: toNumber(cells[3]),
          precisionMacro: toNumber(cells[4]),
          recallMacro: toNumber(cells[5]),
          f1Macro: toNumber(cells[6]),
          precisionWeighted: toNumber(cells[7]),
          recallWeighted: toNumber(cells[8]),
          f1Weighted: toNumber(cells[9]),
          inferenceTimeSec: toNumber(cells[10]),
          modelSizeMb: toNumber(cells[11]),
        });
      }
      return { rows, catatan: EVALUASI_CATATAN };
    } catch {
      // Coba path alternatif.
    }
  }
  return { rows: [], catatan: EVALUASI_CATATAN };
}

function csvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildLaporanCsv(
  dari: string,
  sampai: string,
  summary: LaporanSummary,
  volume: LaporanVolume,
): string {
  const lines: string[] = [];
  lines.push(csvCell(`Laporan tiket layanan transportasi`));
  lines.push(csvCell(`Rentang,Dari,Sampai`));
  lines.push([csvCell(dari), csvCell(sampai)].join(","));
  lines.push([csvCell(`Total Tiket`), csvCell(summary.total)].join(","));
  lines.push([csvCell(`Tiket Selesai`), csvCell(summary.selesai)].join(","));
  lines.push([csvCell(`Tiket Ditolak`), csvCell(summary.ditolak)].join(","));
  lines.push([csvCell(`Rata-rata Waktu Penyelesaian (menit)`), csvCell(summary.rataRataWaktuPenyelesaianMenit ?? "")].join(","));
  lines.push([csvCell(`Median Waktu Penyelesaian (menit)`), csvCell(summary.medianWaktuPenyelesaianMenit ?? "")].join(","));
  lines.push("");
  lines.push(csvCell(`Volume per Kategori`));
  for (const item of volume.kategori) {
    lines.push([csvCell(item.nama), csvCell(item.total)].join(","));
  }
  lines.push("");
  lines.push(csvCell(`Volume per Prioritas`));
  for (const item of volume.prioritas) {
    lines.push([csvCell(item.nama), csvCell(item.total)].join(","));
  }
  lines.push("");
  lines.push(csvCell(`Volume per Moda`));
  for (const item of volume.moda) {
    lines.push([csvCell(item.nama), csvCell(item.total)].join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}
