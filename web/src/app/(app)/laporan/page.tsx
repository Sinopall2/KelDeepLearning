import type { Metadata } from "next";

import { LaporanContent } from "@/components/laporan/LaporanContent";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Laporan",
};

export const dynamic = "force-dynamic";

interface LaporanPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function readParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim();
}

export default async function LaporanPage({ searchParams }: LaporanPageProps) {
  const params = await searchParams;
  const dari = readParam(params.dari);
  const sampai = readParam(params.sampai);

  return (
    <div>
      <PageHeader title="Laporan" description="Laporan periodik dan panel evaluasi model." />
      <LaporanContent initialDari={dari} initialSampai={sampai} />
    </div>
  );
}
