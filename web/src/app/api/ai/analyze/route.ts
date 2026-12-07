import { NextResponse } from "next/server";

import { requireApiAdmin } from "@/lib/http";
import { MlClientError, predictComplaint } from "@/lib/mlClient";
import { evaluateReview } from "@/lib/rules";
import { getActiveConfidenceThreshold } from "@/lib/settings";
import { analyzeRequestSchema } from "@/lib/validation";
import type { AnalyzeResponse } from "@/types/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonError(
  status: number,
  code: string,
  message: string,
  fields?: Array<{ path: string; message: string }>,
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(fields && fields.length > 0 ? { fields } : {}),
      },
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function handleMlError(error: unknown): NextResponse {
  if (error instanceof MlClientError) {
    if (error.code === "timeout") {
      return jsonError(504, "AI_TIMEOUT", "Analisis melebihi batas waktu. Silakan coba lagi.");
    }
    if (error.code === "invalid_response") {
      return jsonError(
        502,
        "AI_INVALID_RESPONSE",
        "Layanan AI tidak mengembalikan hasil yang valid. Silakan coba lagi atau isi klasifikasi manual.",
      );
    }
    if (error.code === "http_error") {
      return jsonError(
        502,
        "AI_REJECTED",
        "Permintaan analisis ditolak oleh layanan AI. Periksa kembali teks keluhan.",
      );
    }
    return jsonError(
      503,
      "AI_UNAVAILABLE",
      "Layanan AI tidak tersedia. Tiket tetap dapat dibuat dengan klasifikasi manual.",
    );
  }

  console.error("Analisis AI gagal:", error);
  return jsonError(
    500,
    "AI_INTERNAL_ERROR",
    "Terjadi kesalahan saat memproses analisis. Silakan coba lagi.",
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const guard = await requireApiAdmin();
  if (!guard.ok) {
    return guard.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Body permintaan harus berupa JSON.");
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Periksa kembali teks keluhan.",
      parsed.error.issues.map((issue) => ({
        path: issue.path.join(".") || "body",
        message: issue.message,
      })),
    );
  }

  try {
    const prediction = await predictComplaint(parsed.data);
    const threshold = await getActiveConfidenceThreshold();
    const review = evaluateReview(prediction, threshold);
    const response: AnalyzeResponse = {
      ...prediction,
      threshold,
      ...review,
    };

    return NextResponse.json(response, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleMlError(error);
  }
}
