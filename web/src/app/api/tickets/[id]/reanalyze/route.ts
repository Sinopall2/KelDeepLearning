import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { reanalyzeTicket } from "@/lib/tickets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/tickets/[id]/reanalyze
 * Menjalankan ulang prediksi AI untuk tiket yang belum direview/final.
 * Kegagalan AI tidak mengubah tiket; PredictionLog kegagalan tetap dicatat.
 */
export async function POST(_request: Request, context: RouteContext): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  const { id } = await context.params;
  const result = await reanalyzeTicket(id, guard.user.id);

  if (!result.ok) {
    const status =
      result.code === "NOT_FOUND"
        ? 404
        : result.code === "AI_UNAVAILABLE"
          ? 503
          : result.code === "VALIDATION"
            ? 422
            : 409;
    return jsonError(status, result.code, result.message);
  }

  return jsonData(result.data);
}
