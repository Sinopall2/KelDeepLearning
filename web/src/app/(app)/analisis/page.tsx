import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui/PageHeader";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Analisis Pesan AI",
};

export default function AnalisisPage() {
  return (
    <div>
      <PageHeader
        title="Analisis Pesan AI"
        description="Uji teks keluhan sebelum membuat tiket."
      />
      <div className="rounded-lg border border-line bg-surface p-6 shadow-xs">
        <h2 className="text-h2 font-semibold text-ink">Halaman sedang disiapkan</h2>
        <p className="mt-2 max-w-prose text-body-sm text-ink-muted">
          Kotak analisis, contoh keluhan, dan tombol “Buat tiket dari analisis ini” akan dibangun
          pada fase berikutnya. Endpoint <code className="font-mono text-caption">POST /api/ai/analyze</code>{" "}
          sudah tersedia dan dilindungi sesi login.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/tickets/new" className={buttonClass()}>
            Buat tiket manual
          </Link>
          <Link href="/tickets" className={buttonClass({ variant: "secondary" })}>
            Lihat daftar tiket
          </Link>
        </div>
      </div>
    </div>
  );
}
