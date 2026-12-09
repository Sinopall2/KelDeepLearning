import Link from "next/link";

import { buttonClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-line bg-surface p-6 text-center shadow-sm sm:p-8">
        <p className="text-caption font-semibold uppercase tracking-wide text-brand-700">404</p>
        <h1 className="mt-2 text-display font-bold text-ink">Tidak ditemukan</h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          Halaman atau tiket yang Anda cari tidak tersedia. Periksa kembali tautan atau buka daftar
          tiket.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/tickets" className={buttonClass()}>
            Ke daftar tiket
          </Link>
          <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
            Ke dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
