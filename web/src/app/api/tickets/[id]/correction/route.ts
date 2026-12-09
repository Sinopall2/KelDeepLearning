import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser, zodFields } from "@/lib/http";
import { applyCorrection } from "@/lib/tickets";
import { correctionSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = correctionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali nilai final.",
      zodFields(parsed.error.issues),
    );
  }

  const { id } = await context.params;
  const result = await applyCorrection(id, {
    kategoriFinal: parsed.data.kategoriFinal,
    prioritasFinal: parsed.data.prioritasFinal,
    alasan: parsed.data.alasan,
    actorId: guard.user.id,
  });

  if (!result.ok) {
    const status = result.code === "NOT_FOUND" ? 404 : result.code === "VALIDATION" ? 422 : 409;
    return jsonError(status, result.code, result.message);
  }

  return jsonData(result.data);
}
