import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { jsonData } from "@/lib/http";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import {
  KATEGORI_TAMPILAN,
  PRIORITAS_TAMPILAN,
  formatDateTimeShortWib,
  parseCitizenReportMetadata,
} from "@/types/ticket";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function publicSummary(text: string): string {
  const summary = text
    .replace(/^\[Lokasi: [^\]]+\] ?/, "")
    .replace(/^\[Kategori: [^\]]+\] ?/, "")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email disamarkan]")
    .replace(/(?:\+?62|0)(?:[\s.-]?\d){8,13}/g, "[nomor disamarkan]")
    .replace(/\s+/g, " ")
    .trim();
  return summary.length > 180 ? `${summary.slice(0, 177).trimEnd()}…` : summary;
}

export async function GET(request: Request): Promise<NextResponse> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "local";
  const limit = checkPublicRateLimit(`public-recent:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi sebentar." } },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const tickets = await prisma.ticket.findMany({
    where: { sumber: "WARGA" },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      kode: true,
      teks: true,
      status: true,
      kategoriFinal: true,
      kategoriAi: true,
      prioritasFinal: true,
      prioritasAi: true,
      createdAt: true,
      events: {
        where: { tipe: "DIBUAT" },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: { metadata: true },
      },
    },
  });

  return jsonData(
    tickets.map((ticket) => {
      const reportMetadata = parseCitizenReportMetadata(ticket.events[0]?.metadata);
      const kategori = reportMetadata.kategoriWarga ?? ticket.kategoriFinal ?? ticket.kategoriAi;
      const prioritas = ticket.prioritasFinal ?? ticket.prioritasAi;
      const kategoriKey = kategori as keyof typeof KATEGORI_TAMPILAN | null;
      const prioritasKey = prioritas as keyof typeof PRIORITAS_TAMPILAN | null;
      return {
        code: ticket.kode,
        description: publicSummary(ticket.teks),
        category: kategoriKey ? KATEGORI_TAMPILAN[kategoriKey] ?? kategori : "Menunggu kategori",
        status:
          ticket.status === "DIPROSES"
            ? "Diproses"
            : ticket.status === "SELESAI"
              ? "Selesai"
              : ticket.status === "DITOLAK"
                ? "Ditolak"
                : "Baru",
        priority: prioritasKey ? PRIORITAS_TAMPILAN[prioritasKey] ?? prioritas : "Belum ditetapkan",
        date: formatDateTimeShortWib(ticket.createdAt),
      };
    }),
  );
}
