import { prisma } from "@/lib/db";
import {
  formatDateKeyWib,
  KATEGORI_LABELS,
  KATEGORI_TAMPILAN,
  PRIORITAS_TAMPILAN,
  type Kategori,
  type Prioritas,
} from "@/types/ticket";

const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_TIME_ZONE = "Asia/Jakarta";

export interface DashboardSummary {
  total: number;
  baru: number;
  perluReview: number;
  rataRataWaktuPenyelesaianMenit: number | null;
}

export interface DashboardDistribusiItem {
  key: string;
  nama: string;
  total: number;
}

export interface DashboardDistribusi {
  kategori: DashboardDistribusiItem[];
  prioritas: DashboardDistribusiItem[];
}

export interface DashboardTrenItem {
  tanggal: string;
  label: string;
  total: number;
}

export interface DashboardTren {
  dari: string;
  sampai: string;
  hari: DashboardTrenItem[];
}

export interface DashboardHighPrioritasItem {
  id: string;
  kode: string;
  teks: string;
  status: string;
  kategoriAi: string | null;
  kategoriFinal: string | null;
  prioritasAi: string | null;
  prioritasFinal: string | null;
  isReviewed: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const [total, baru, perluReview, resolvedTickets] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: "BARU" } }),
    prisma.ticket.count({ where: { status: "BARU", isReviewed: false } }),
    prisma.ticket.findMany({
      where: { status: "SELESAI", resolvedAt: { not: null } },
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
    total,
    baru,
    perluReview,
    rataRataWaktuPenyelesaianMenit: rataRata === null ? null : Number(rataRata.toFixed(2)),
  };
}

export async function getDashboardDistribusi(): Promise<DashboardDistribusi> {
  const tickets = await prisma.ticket.findMany({
    select: {
      kategoriFinal: true,
      kategoriAi: true,
      prioritasFinal: true,
      prioritasAi: true,
    },
  });

  const kategoriTotals = new Map<string, number>();
  const prioritasTotals = new Map<string, number>();

  for (const ticket of tickets) {
    const kategori = ticket.kategoriFinal ?? ticket.kategoriAi;
    if (kategori) {
      kategoriTotals.set(kategori, (kategoriTotals.get(kategori) ?? 0) + 1);
    }

    const prioritas = ticket.prioritasFinal ?? ticket.prioritasAi;
    if (prioritas) {
      prioritasTotals.set(prioritas, (prioritasTotals.get(prioritas) ?? 0) + 1);
    }
  }

  const kategori = KATEGORI_LABELS.map((key) => ({
    key,
    nama: KATEGORI_TAMPILAN[key as Kategori],
    total: kategoriTotals.get(key) ?? 0,
  }));

  const prioritasOrder: Prioritas[] = ["HIGH", "MEDIUM", "LOW"];
  const prioritas = prioritasOrder.map((key) => ({
    key,
    nama: PRIORITAS_TAMPILAN[key],
    total: prioritasTotals.get(key) ?? 0,
  }));

  return { kategori, prioritas };
}

/** Mulai hari di zona waktu Asia/Jakarta (WIB) untuk nilai Date. */
function wibDayStart(date: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const startUtc = Date.UTC(get("year"), get("month") - 1, get("day"));
  return new Date(startUtc + 7 * 60 * 60 * 1000);
}

export async function getDashboardTren(): Promise<DashboardTren> {
  const today = wibDayStart(new Date());
  const start = new Date(today.getTime() - 6 * DAY_MS);
  const end = new Date(today.getTime() + DAY_MS - 1);

  const tickets = await prisma.ticket.findMany({
    where: { createdAt: { gte: start, lte: end } },
    select: { createdAt: true },
  });

  const totalsByDate = new Map<string, number>();
  for (const ticket of tickets) {
    const key = formatDateKeyWib(ticket.createdAt);
    totalsByDate.set(key, (totalsByDate.get(key) ?? 0) + 1);
  }

  const hari: DashboardTrenItem[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(start.getTime() + offset * DAY_MS);
    const key = formatDateKeyWib(date);
    hari.push({
      tanggal: key,
      label: new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        timeZone: WIB_TIME_ZONE,
      }).format(date),
      total: totalsByDate.get(key) ?? 0,
    });
  }

  const sampai = hari[hari.length - 1]?.tanggal ?? formatDateKeyWib(end);
  const dari = hari[0]?.tanggal ?? formatDateKeyWib(start);

  return { dari, sampai, hari };
}

export async function getDashboardHighPrioritas(): Promise<DashboardHighPrioritasItem[]> {
  const items = await prisma.ticket.findMany({
    where: {
      OR: [{ prioritasFinal: "HIGH" }, { prioritasAi: "HIGH" }],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 5,
    select: {
      id: true,
      kode: true,
      teks: true,
      status: true,
      kategoriAi: true,
      kategoriFinal: true,
      prioritasAi: true,
      prioritasFinal: true,
      isReviewed: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return items.map((item) => ({
    id: item.id,
    kode: item.kode,
    teks: item.teks,
    status: item.status,
    kategoriAi: item.kategoriAi,
    kategoriFinal: item.kategoriFinal,
    prioritasAi: item.prioritasAi,
    prioritasFinal: item.prioritasFinal,
    isReviewed: item.isReviewed,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));
}
