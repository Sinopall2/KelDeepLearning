import type { Metadata } from "next";
import Link from "next/link";

import { LaporForm } from "@/app/(public)/lapor/lapor-form";
import { TransitMap } from "@/components/lapor/TransitMap";
import { LatestReports } from "@/components/lapor/LatestReports";

export const metadata: Metadata = {
  title: "Laporkan Keluhan",
};

export default function LaporPage() {
  return (
    <main id="beranda" className="min-h-screen bg-[#F4FAFF] text-[#25364A]">
      <header className="sticky top-0 z-30 border-b border-[#D1E0EE] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/lapor" className="flex items-center gap-3" aria-label="LapoIN! beranda">
            <span className="lapoin-brand-mark flex h-11 w-11 items-center justify-center rounded-[13px] border border-[#E6C93D] bg-[#FFD84D] text-[#25364A]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M4 10v4h3l5 4V6l-5 4H4Z" fill="currentColor" strokeLinejoin="round" />
                <path d="M16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" strokeLinecap="round" />
              </svg>
            </span>
            <span>
              <span className="block text-lg font-black leading-none text-[#25364A]">laporIN!</span>
              <span className="mt-1 block text-xs text-[#25364A]">Posko Transportasi</span>
            </span>
          </Link>
        </div>
      </header>

      <section id="lapor-cepat" className="mx-auto max-w-[1280px] px-5 py-10 sm:px-8 lg:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 xl:gap-12">
          <div className="min-w-0 lg:pt-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C0C7D1] bg-[#E7F2FF] px-3 py-1.5 text-xs font-bold text-[#003352]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" aria-hidden="true" />
              Posko aktif • Rata-rata selesai 11 jam 8 menit
            </div>
            <h1 className="mt-5 w-full max-w-xl break-words text-4xl font-black leading-[1.04] tracking-[-0.035em] text-[#161C20] sm:text-5xl lg:text-[3.25rem] xl:text-6xl" data-reveal-words>
              Suarakan kendala transportasi publik, pantau tuntasnya.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#40474F]">
              Bus terlambat, eskalator stasiun mati, atau layanan petugas bermasalah? Kirim laporan langsung ke posko operasional dalam hitungan menit.
            </p>
            <div className="mt-6" data-reveal>
              <TransitMap />
            </div>
          </div>
          <div className="min-w-0" data-reveal>
            <LaporForm />
          </div>
        </div>
      </section>

      <LatestReports />

      <footer className="border-t border-[#C0C7D1] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-5 py-6 text-xs text-[#707881] sm:px-8 sm:flex-row sm:items-center sm:justify-between">
          <span>laporIN! — Layanan Terpadu Keluhan Transportasi Publik</span>
          <Link href="/login" className="font-bold text-[#00507D]">Masuk petugas</Link>
        </div>
      </footer>
    </main>
  );
}
