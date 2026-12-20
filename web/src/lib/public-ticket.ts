import { prisma } from "@/lib/db";
import { createTicket, saveTicketPrediction } from "@/lib/tickets";
import { safeCompareToken } from "@/lib/token";
import {
  isStatus,
  STATUS_TAMPILAN,
  type Status,
} from "@/types/ticket";

/** Pesan umum per status; dipakai bila admin belum menulis catatan publik. */
const STATUS_PUBLIC_NOTE: Record<Status, string> = {
  BARU: "Keluhan sudah diterima dan sedang menunggu pemeriksaan admin.",
  DIPROSES: "Keluhan sedang ditangani oleh admin layanan.",
  SELESAI: "Keluhan sudah selesai ditangani.",
  DITOLAK: "Keluhan belum dapat ditindaklanjuti. Hubungi layanan untuk keterangan lanjutan.",
};

const MAX_PUBLIC_NOTE_LENGTH = 500;

export interface CreatePublicTicketInput {
  nama: string;
  kontak?: string;
  moda?: string;
  teks: string;
}

export interface CreatePublicTicketResult {
  kode: string;
  token: string;
  message: string;
}

/**
 * Membuat tiket dari portal publik.
 *
 * Tiket selalu tersimpan meskipun layanan AI gagal; kegagalan hanya dicatat di
 * PredictionLog agar bisa ditinjau admin. Hasil AI tidak pernah dikembalikan ke sini.
 */
export async function createPublicTicket(
  input: CreatePublicTicketInput,
): Promise<CreatePublicTicketResult> {
  const ticket = await createTicket({
    teks: input.teks,
    moda: input.moda,
    pelaporNama: input.nama,
    pelaporKontak: input.kontak,
    sumber: "WARGA",
    actorId: null,
  });

  if (!ticket.trackingToken) {
    throw new Error("Token status tiket warga tidak dapat dibuat.");
  }

  try {
    await saveTicketPrediction({
      ticketId: ticket.id,
      teks: input.teks,
      transportMode: input.moda,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Prediksi AI gagal.";
    console.error("Prediksi AI untuk tiket warga gagal:", message);
  }

  return {
    kode: ticket.kode,
    token: ticket.trackingToken,
    message:
      "Keluhan berhasil dikirim. Simpan kode tiket dan token untuk mengecek status.",
  };
}

export interface PublicTicketStatus {
  kode: string;
  status: Status;
  statusLabel: string;
  catatanPublik: string;
}

/**
 * Mencari tiket warga berdasarkan kode + token.
 *
 * Token dibandingkan secara konstan-waktu. Tiket admin tidak memiliki token,
 * sehingga tidak pernah dapat diakses lewat portal publik.
 */
export async function getPublicTicketStatus(
  kode: string,
  token: string,
): Promise<PublicTicketStatus | null> {
  const ticket = await prisma.ticket.findFirst({
    where: { kode, sumber: "WARGA", trackingToken: { not: null } },
    select: {
      kode: true,
      status: true,
      trackingToken: true,
      events: {
        where: { tipe: "STATUS" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { catatan: true },
      },
    },
  });

  if (!ticket || !ticket.trackingToken) {
    return null;
  }
  if (!safeCompareToken(ticket.trackingToken, token)) {
    return null;
  }
  if (!isStatus(ticket.status)) {
    return null;
  }

  const adminNote = ticket.events[0]?.catatan?.trim();
  const catatanPublik =
    adminNote && adminNote.length > 0
      ? adminNote.slice(0, MAX_PUBLIC_NOTE_LENGTH)
      : STATUS_PUBLIC_NOTE[ticket.status];

  return {
    kode: ticket.kode,
    status: ticket.status,
    statusLabel: STATUS_TAMPILAN[ticket.status],
    catatanPublik,
  };
}

/** Moda yang digambarkan di peta beranda. */
export const PORTAL_MODA = ["BUS", "KERETA", "ANGKOT"] as const;
export type PortalModa = (typeof PORTAL_MODA)[number];

export interface PortalLaporanItem {
  /** Kunci tampilan anonim (bukan id/kode tiket). */
  key: string;
  kategori: string | null;
  prioritas: string | null;
  moda: string | null;
  status: string;
  createdAt: string;
}

export interface PortalOverview {
  /** Rata-rata menit dari dibuat hingga selesai; null bila belum ada tiket selesai. */
  rataRataSelesaiMenit: number | null;
  /** Jumlah tiket aktif (BARU/DIPROSES) per moda peta. */
  aktifPerModa: Record<PortalModa, number>;
  /**
   * Laporan terbaru dalam bentuk anonim: tanpa id, kode, teks, nama, kontak,
   * maupun hasil AI (US-W2/US-W3). Prioritas hanya nilai final dari admin.
   */
  terbaru: PortalLaporanItem[];
}

const PORTAL_FEED_LIMIT = 9;

export async function getPublicPortalOverview(): Promise<PortalOverview> {
  const [selesai, aktif, terbaru] = await Promise.all([
    prisma.ticket.findMany({
      where: { status: "SELESAI", resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
    }),
    prisma.ticket.groupBy({
      by: ["moda"],
      where: { status: { in: ["BARU", "DIPROSES"] }, moda: { in: [...PORTAL_MODA] } },
      _count: { _all: true },
    }),
    // Semua tiket terbaru tampil apa pun statusnya, termasuk yang belum ditinjau admin.
    prisma.ticket.findMany({
      orderBy: { createdAt: "desc" },
      take: PORTAL_FEED_LIMIT,
      select: {
        kategoriFinal: true,
        prioritasFinal: true,
        moda: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const durasi = selesai
    .map((t) => (t.resolvedAt ? (t.resolvedAt.getTime() - t.createdAt.getTime()) / 60_000 : NaN))
    .filter((menit) => Number.isFinite(menit) && menit >= 0);

  const aktifPerModa: Record<PortalModa, number> = { BUS: 0, KERETA: 0, ANGKOT: 0 };
  for (const row of aktif) {
    if (row.moda && (PORTAL_MODA as readonly string[]).includes(row.moda)) {
      aktifPerModa[row.moda as PortalModa] = row._count._all;
    }
  }

  return {
    rataRataSelesaiMenit:
      durasi.length > 0 ? durasi.reduce((a, b) => a + b, 0) / durasi.length : null,
    aktifPerModa,
    terbaru: terbaru.map((t, index) => ({
      key: `${t.createdAt.getTime()}-${terbaru.filter((u, j) => j < index && u.createdAt.getTime() === t.createdAt.getTime()).length}`,
      kategori: t.kategoriFinal,
      prioritas: t.prioritasFinal,
      moda: t.moda,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    })),
  };
}
