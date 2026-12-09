import { NextResponse } from "next/server";

import { jsonData, jsonError, zodFields } from "@/lib/http";
import { getPublicTicketStatus } from "@/lib/public-ticket";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { publicStatusQuerySchema } from "@/lib/validation";
import { STATUS_TAMPILAN, formatDateTimeWib } from "@/types/ticket";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const kode = new URL(request.url).searchParams.get("kode") ?? "";
  const parsed = publicStatusQuerySchema.safeParse({ kode });
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali kode laporan.",
      zodFields(parsed.error.issues),
    );
  }

  const ticket = await getPublicTicketStatus(parsed.data.kode, parsed.data.token);
  if (!ticket) {
    return jsonError(404, "TICKET_NOT_FOUND", "Kode laporan tidak ditemukan.");
  }
  const status = ticket.status as keyof typeof STATUS_TAMPILAN;
  return jsonData({
    kode: ticket.kode,
    status,
    statusLabel: STATUS_TAMPILAN[status] ?? ticket.status,
    createdAt: formatDateTimeWib(ticket.createdAt),
    updatedAt: formatDateTimeWib(ticket.updatedAt),
    catatanPublik:
      status === "SELESAI"
        ? "Laporan telah ditindaklanjuti."
        : status === "DITOLAK"
          ? "Laporan ditutup oleh petugas."
          : "Laporan sedang diproses oleh petugas.",
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "local";
  const limit = checkPublicRateLimit(`public-status:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      `Terlalu banyak pengecekan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = publicStatusQuerySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali kode laporan.",
      zodFields(parsed.error.issues),
    );
  }

  const ticket = await getPublicTicketStatus(parsed.data.kode, parsed.data.token);

  if (!ticket) {
    return jsonError(404, "TICKET_NOT_FOUND", "Kode laporan tidak ditemukan.");
  }

  const status = ticket.status as keyof typeof STATUS_TAMPILAN;
  return jsonData({
    kode: ticket.kode,
    status,
    statusLabel: STATUS_TAMPILAN[status] ?? ticket.status,
    createdAt: formatDateTimeWib(ticket.createdAt),
    updatedAt: formatDateTimeWib(ticket.updatedAt),
  });
}
