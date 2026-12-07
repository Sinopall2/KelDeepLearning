import type { Metadata } from "next";

import { CekStatusForm } from "@/app/(public)/cek-status/cek-status-form";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Cek Status Tiket",
};

interface CekStatusPageProps {
  searchParams: Promise<{ kode?: string | string[] }>;
}

export default async function CekStatusPage({ searchParams }: CekStatusPageProps) {
  const params = await searchParams;
  const rawKode = Array.isArray(params.kode) ? params.kode[0] : params.kode;
  const initialKode = (rawKode ?? "").trim().toUpperCase().slice(0, 40);

  return (
    <div>
      <PageHeader
        title="Cek Status Tiket"
        description="Masukkan kode tiket dan token yang Anda terima saat mengirim keluhan."
        backHref="/"
        backLabel="Kembali ke beranda"
      />
      <CekStatusForm initialKode={initialKode} />
    </div>
  );
}
