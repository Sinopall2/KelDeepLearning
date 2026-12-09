import type { Metadata } from "next";
import Link from "next/link";

import { CekStatusForm } from "@/app/(public)/cek-status/cek-status-form";

export const metadata: Metadata = {
  title: "Cek Status Laporan",
};

export default async function CekStatusPage({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawKode = Array.isArray(params.kode) ? params.kode[0] : params.kode;
  const initialKode = (rawKode ?? "").slice(0, 40).toUpperCase();

  return (
    <main className="min-h-screen bg-[#FFFDF6] text-[#25364A]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/lapor" className="flex items-center gap-3" aria-label="LapoIN! beranda">
          <span className="lapoin-brand-mark flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FFF3BD] text-sm font-black">
            LI!
          </span>
          <span className="text-xl font-black">LapoIN!</span>
        </Link>
        <Link
          href="/lapor"
          className="flex min-h-10 items-center justify-center rounded-xl bg-[#FFD84D] px-4 text-sm font-black shadow-[3px_3px_0_#25364A]"
        >
          Buat laporan
        </Link>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:py-20">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#2F78A8]">Lacak laporan</p>
          <h1 className="mt-4 text-5xl font-black leading-[0.96] tracking-[-0.05em] sm:text-6xl" data-reveal-words>
            Sudah sampai mana laporannya?
          </h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-[#5D6B7A]">
            Masukkan kode laporan yang muncul setelah laporan berhasil dikirim.
          </p>
        </div>
        <CekStatusForm initialKode={initialKode} />
      </section>
    </main>
  );
}
