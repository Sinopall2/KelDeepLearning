import { NextResponse } from "next/server";

import { jsonData, jsonError, zodFields } from "@/lib/http";
import { createPublicTicket } from "@/lib/public-ticket";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { publicTicketSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  const response = jsonError(
    429,
    "RATE_LIMITED",
    "Terlalu banyak kiriman. Silakan coba lagi beberapa saat lagi.",
  );
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}

export async function POST(request: Request): Promise<NextResponse> {
  const limit = checkRateLimit("public-keluhan", clientIp(request), RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return rateLimitResponse(limit.retryAfterSeconds);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Permintaan tidak dapat diproses.");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonError(400, "INVALID_BODY", "Permintaan tidak dapat diproses.");
  }

  // Honeypot: hanya bot yang mengisi field tersembunyi ini.
  const honeypot = (body as { website?: unknown }).website;
  if (typeof honeypot === "string" && honeypot.trim().length > 0) {
    return jsonError(400, "INVALID_BODY", "Permintaan tidak dapat diproses.");
  }

  const parsed = publicTicketSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali isian Anda.",
      zodFields(parsed.error.issues),
    );
  }

  try {
    const result = await createPublicTicket({
      nama: parsed.data.nama,
      kontak: parsed.data.kontak,
      moda: parsed.data.moda,
      teks: parsed.data.teks,
    });
    return jsonData(
      {
        kode: result.kode,
        token: result.token,
        message: result.message,
      },
      201,
    );
  } catch (error) {
    // Jangan bocorkan detail internal ke warga.
    console.error("Gagal membuat tiket publik:", error);
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Keluhan belum dapat diproses. Silakan coba lagi.",
    );
  }
}
