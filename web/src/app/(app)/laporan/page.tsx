import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui/PageHeader";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Laporan",
};

export default function LaporanPage() {
  return (
    <div>
      <PageHeader title="Laporan" description="Laporan periodik dan panel evaluasi model." />
      <div className="rounded-lg border border-line bg-surface p-6 shadow-xs">
        <h2 className="text-h2 font-semibold text-ink">Halaman sedang disiapkan</h2>
        <p className="mt-2 max-w-prose text-body-sm text-ink-muted">
          Laporan volume per kategori/prioritas/moda, waktu penyelesaian, ekspor CSV, dan panel
          Evaluasi Model akan dibangun pada fase berikutnya. Nilai performa nantinya dibaca langsung
          dari <code className="font-mono text-caption">docs/evaluation/tables/tabel_perbandingan_model.csv</code>.
        </p>
        <div className="mt-4">
          <Link href="/tickets" className={buttonClass({ variant: "secondary" })}>
            Lihat tiket
          </Link>
        </div>
      </div>
    </div>
  );
}
