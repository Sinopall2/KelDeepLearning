import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getEvaluasiModel } from "@/lib/laporan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const evaluasi = await getEvaluasiModel();
    return jsonData(evaluasi);
  } catch (error) {
    console.error("Laporan evaluasi gagal dimuat:", error);
    return jsonError(500, "LAPORAN_LOAD_FAILED", "Data evaluasi model gagal dimuat. Silakan coba lagi.");
  }
}
