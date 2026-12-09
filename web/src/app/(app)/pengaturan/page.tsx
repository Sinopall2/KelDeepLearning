import type { Metadata } from "next";

import { PageHeader } from "@/components/ui/PageHeader";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Pengaturan",
};

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  await requireAdmin();

  return (
    <div>
      <PageHeader
        title="Pengaturan"
        description="Konfigurasi ambang confidence dan status layanan AI."
      />
      <div className="rounded-lg border border-line bg-surface p-6 shadow-xs">
        <h2 className="text-h2 font-semibold text-ink">Halaman sedang disiapkan</h2>
        <p className="mt-2 max-w-prose text-body-sm text-ink-muted">
          Form ambang confidence, hint pola rawan, dan pemeriksaan kesehatan layanan AI akan
          dibangun pada fase berikutnya. Nilai awal sudah tersedia di tabel{" "}
          <code className="font-mono text-caption">Setting</code>.
        </p>
      </div>
    </div>
  );
}
