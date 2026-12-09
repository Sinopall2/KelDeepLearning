import { prisma } from "@/lib/db";
import { createPublicTrackingToken } from "@/lib/token";
import { createTicket, saveTicketPrediction } from "@/lib/tickets";

export async function createPublicTicket(input: {
  teks: string;
  moda?: string;
  lokasi?: string;
  kategoriWarga?: string;
  nama?: string;
  kontak?: string;
}) {
  const ticket = await createTicket({
    teks: input.teks,
    moda: input.moda,
    lokasi: input.lokasi,
    kategoriWarga: input.kategoriWarga,
    pelaporNama: input.nama,
    pelaporKontak: input.kontak,
  });
  await saveTicketPrediction({
    ticketId: ticket.id,
    teks: input.teks,
    transportMode: input.moda,
  }).catch(() => null);
  return {
    ...ticket,
    trackingToken: ticket.trackingToken ?? createPublicTrackingToken(),
  };
}

export async function getPublicTicketStatus(kode: string, token?: string) {
  const ticket = await prisma.ticket.findFirst({
    where: {
      kode: kode.toUpperCase(),
      ...(token ? { trackingToken: token } : {}),
    },
    select: {
      kode: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      resolvedAt: true,
    },
  });
  return ticket
    ? {
        ...ticket,
        statusLabel:
          ticket.status === "BARU"
            ? "Baru"
            : ticket.status === "DIPROSES"
              ? "Diproses"
              : ticket.status === "SELESAI"
                ? "Selesai"
                : "Ditolak",
        catatanPublik:
          ticket.status === "SELESAI"
            ? "Laporan telah ditindaklanjuti."
            : ticket.status === "DITOLAK"
              ? "Laporan ditutup oleh petugas."
              : "Laporan sedang diproses oleh petugas.",
      }
    : null;
}
