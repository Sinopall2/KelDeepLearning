import { NextResponse } from "next/server";

import { jsonData, jsonError, zodFields } from "@/lib/http";
import { getPublicTicketStatus } from "@/lib/public-ticket";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { publicStatusQuerySchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const NOT_FOUND_MESSAGE =
  "Tiket tidak ditemukan. Periksa kembali kode tiket dan token Anda.";

export async function GET(request: Request): Promise<NextResponse> {
  const limit = checkRateLimit("public-status", clientIp(request), RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    const response = jsonError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi.",
    );
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const params = new URL(request.url).searchParams;
  const parsed = publicStatusQuerySchema.safeParse({
    kode: params.get("kode") ?? "",
    token: params.get("token") ?? "",
  });
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Format kode tiket atau token tidak valid.",
      zodFields(parsed.error.issues),
    );
  }

  const result = await getPublicTicketStatus(parsed.data.kode, parsed.data.token);
  if (!result) {
    // Pesan sama untuk kode tidak ada maupun token salah.
    return jsonError(404, "NOT_FOUND", NOT_FOUND_MESSAGE);
  }

  return jsonData({
    kode: result.kode,
    status: result.status,
    statusLabel: result.statusLabel,
    catatanPublik: result.catatanPublik,
  });
}
