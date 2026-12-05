import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getDashboardHighPrioritas } from "@/lib/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const highPrioritas = await getDashboardHighPrioritas();
    return jsonData(highPrioritas);
  } catch (error) {
    console.error("Dashboard high prioritas gagal dimuat:", error);
    return jsonError(
      500,
      "DASHBOARD_LOAD_FAILED",
      "Data tiket prioritas tinggi gagal dimuat. Silakan coba lagi.",
    );
  }
}
