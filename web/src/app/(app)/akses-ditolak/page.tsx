import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/ui/PageHeader";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Akses ditolak",
};

export default function AksesDitolakPage() {
  return (
    <div>
      <PageHeader title="Akses ditolak" description="Halaman ini hanya dapat diakses admin." />
      <div className="rounded-lg border border-line bg-surface p-6 shadow-xs">
        <p className="text-body-sm text-ink-muted">
          Hanya akun admin yang dapat membuka halaman ini. Bila Anda memerlukan akses,
          hubungi koordinator layanan.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/tickets" className={buttonClass()}>
            Kembali ke daftar tiket
          </Link>
          <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
            Ke dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
