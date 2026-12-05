import { NextResponse } from "next/server";

import { jsonData, jsonError, requireApiUser } from "@/lib/http";
import { getDashboardDistribusi } from "@/lib/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const guard = await requireApiUser();
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const distribusi = await getDashboardDistribusi();
    return jsonData(distribusi);
  } catch (error) {
    console.error("Dashboard distribusi gagal dimuat:", error);
    return jsonError(500, "DASHBOARD_LOAD_FAILED", "Data distribusi dashboard gagal dimuat. Silakan coba lagi.");
  }
}
