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
