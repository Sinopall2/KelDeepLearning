import { NextResponse } from "next/server";

import { jsonData, jsonError, zodFields } from "@/lib/http";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { createPublicTicket } from "@/lib/public-ticket";
import { publicTicketSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<NextResponse> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "local";
  const limit = checkPublicRateLimit(`public-create:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return jsonError(
      429,
      "RATE_LIMITED",
      `Terlalu banyak laporan dikirim. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = publicTicketSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali data laporan.",
      zodFields(parsed.error.issues),
    );
  }

  try {
    const ticket = await createPublicTicket({
      teks: parsed.data.teks,
      moda: parsed.data.moda,
      lokasi: parsed.data.lokasi,
      kategoriWarga: parsed.data.kategoriWarga,
      nama: parsed.data.pelaporNama ?? parsed.data.nama,
      kontak: parsed.data.kontak,
    });
    return jsonData({ ticket, message: "Laporan berhasil dikirim.", token: ticket.trackingToken }, 201);
  } catch (error) {
    console.error("Gagal membuat laporan warga:", error);
    return jsonError(
      500,
      "PUBLIC_TICKET_CREATE_FAILED",
      "Laporan gagal disimpan. Silakan coba lagi.",
    );
  }
}
