import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getLaporanSummary } from "@/lib/laporan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  const dari = new URL(request.url).searchParams.get("dari") ?? "";
  const sampai = new URL(request.url).searchParams.get("sampai") ?? "";

  try {
    const summary = await getLaporanSummary(dari, sampai);
    return jsonData(summary);
  } catch (error) {
    console.error("Laporan summary gagal dimuat:", error);
    return jsonError(500, "LAPORAN_LOAD_FAILED", "Data laporan gagal dimuat. Silakan coba lagi.");
  }
}
