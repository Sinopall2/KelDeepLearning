import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getLaporanVolume } from "@/lib/laporan";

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
    const volume = await getLaporanVolume(dari, sampai);
    return jsonData(volume);
  } catch (error) {
    console.error("Laporan volume gagal dimuat:", error);
    return jsonError(500, "LAPORAN_LOAD_FAILED", "Data volume laporan gagal dimuat. Silakan coba lagi.");
  }
}
