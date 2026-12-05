import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { buildLaporanCsv, getLaporanSummary, getLaporanVolume } from "@/lib/laporan";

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
    const volume = await getLaporanVolume(dari, sampai);
    const csv = buildLaporanCsv(dari, sampai, summary, volume);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporan-tiket-${dari}-${sampai}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Laporan export gagal dibuat:", error);
    return jsonError(500, "LAPORAN_LOAD_FAILED", "Data laporan gagal disusun. Silakan coba lagi.");
  }
}
