import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getDashboardTren } from "@/lib/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const tren = await getDashboardTren();
    return jsonData(tren);
  } catch (error) {
    console.error("Dashboard tren gagal dimuat:", error);
    return jsonError(500, "DASHBOARD_LOAD_FAILED", "Data tren dashboard gagal dimuat. Silakan coba lagi.");
  }
}
