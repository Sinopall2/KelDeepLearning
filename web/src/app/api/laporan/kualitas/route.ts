import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getLaporanKualitas } from "@/lib/laporan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const kualitas = await getLaporanKualitas();
    return jsonData(kualitas);
  } catch (error) {
    console.error("Laporan kualitas gagal dimuat:", error);
    return jsonError(500, "LAPORAN_LOAD_FAILED", "Data kualitas AI gagal dimuat. Silakan coba lagi.");
  }
}
