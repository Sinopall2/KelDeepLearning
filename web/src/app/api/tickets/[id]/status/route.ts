import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser, zodFields } from "@/lib/http";
import { changeTicketStatus } from "@/lib/tickets";
import { statusUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext): Promise<NextResponse> {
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

  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali status dan catatan.",
      zodFields(parsed.error.issues),
    );
  }

  const { id } = await context.params;
  const result = await changeTicketStatus(id, {
    status: parsed.data.status,
    catatan: parsed.data.catatan,
    expectedUpdatedAt: parsed.data.expectedUpdatedAt,
    actorId: guard.user.id,
  });

  if (!result.ok) {
    const status = result.code === "NOT_FOUND" ? 404 : result.code === "VALIDATION" ? 422 : 409;
    return jsonError(status, result.code, result.message);
  }

  return jsonData(result.data);
}
