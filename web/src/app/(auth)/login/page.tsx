import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/(auth)/login/login-form";
import { getSafeNextPath, getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Masuk",
};

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[]; logout?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getSessionUser();
  const params = await searchParams;
  const nextValue = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = getSafeNextPath(nextValue);
  const logoutValue = Array.isArray(params.logout) ? params.logout[0] : params.logout;

  if (user) {
    redirect(nextPath ?? "/tickets");
  }

  const logoutNotice = logoutValue === "1";

  return (
    <main className="min-h-screen bg-white text-[#25364A]">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]">
        <aside className="relative flex min-h-[460px] flex-col justify-between overflow-hidden border-b border-[#D1E0EE] bg-[#F4FAFF] px-5 py-6 sm:px-10 sm:py-8 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-12 lg:py-10 xl:px-16">
          <div className="lapoin-grid absolute inset-0 opacity-40" aria-hidden="true" />
          <Link href="/lapor" className="relative flex items-center justify-between gap-4 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00507D]">
            <span className="flex items-center gap-3">
              <span className="lapoin-brand-mark flex h-10 w-10 items-center justify-center rounded-lg border border-[#C0C7D1] bg-[#FCDF46] text-sm font-black text-[#393000]">
                LI!
              </span>
              <span>
                <span className="block text-lg font-black leading-none text-[#25364A]">laporIN!</span>
                <span className="mt-1 block text-xs text-[#5D6B7A]">Posko Transportasi</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D1E0EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#003352]">
              <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
              Posko transportasi
            </span>
          </Link>

          <div className="relative my-auto flex max-w-lg flex-col items-start gap-5 py-10">
            <span className="rounded-full border border-[#D1E0EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#00507D]">
              Suara warga, respons lebih cepat
            </span>
            <h1 className="text-4xl font-black leading-[1.02] tracking-[-0.045em] text-[#161C20] sm:text-5xl xl:text-6xl" data-reveal-words>
              Laporan masuk. Solusi bergerak.
            </h1>
            <p className="max-w-md text-base leading-7 text-[#5D6B7A] sm:text-lg">
              Kelola keluhan transportasi dalam satu posko yang jelas, ramah, dan terbantu AI.
            </p>

            <div className="w-full rounded-xl border border-[#D1E0EE] bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5D6B7A]">Alur tindak lanjut tiket</span>
                <span className="font-mono text-[11px] font-medium text-[#00507D]">SLA &lt; 24 jam</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="login-flow-step inline-flex items-center rounded-full bg-[#E7F2FF] px-3 py-1.5 text-[11px] font-bold text-[#003352]">
                  BARU
                </span>
                <span className="text-xs text-[#7B8997]" aria-hidden="true">→</span>
                <span className="login-flow-step inline-flex items-center rounded-full bg-[#FFF1B9] px-3 py-1.5 text-[11px] font-bold text-[#393000] [animation-delay:200ms]">
                  DIPROSES
                </span>
                <span className="text-xs text-[#7B8997]" aria-hidden="true">→</span>
                <span className="login-flow-step inline-flex items-center rounded-full bg-[#DCFCE7] px-3 py-1.5 text-[11px] font-bold text-[#14532D] [animation-delay:400ms]">
                  SELESAI
                </span>
              </div>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-[#D1E0EE] pt-4">
            <span className="rounded-lg bg-[#FCDF46] px-3 py-1.5 text-[11px] font-bold text-[#393000]">
              BARU → DIPROSES → SELESAI
            </span>
            <span className="font-mono text-[10px] text-[#5D6B7A]">POSKO OPERASIONAL • V2.4</span>
          </div>
        </aside>

        <section className="flex min-h-[700px] items-center justify-center bg-white px-5 py-10 sm:px-10 lg:min-h-screen lg:px-12 lg:py-14 xl:px-16">
          <div className="w-full max-w-md" data-reveal>
            <header className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00507D]">Portal Petugas</p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-[#161C20]">Selamat datang!</h2>
              <p className="mt-2 text-sm leading-6 text-[#5D6B7A]">
                Masuk untuk mengelola laporan warga dan menentukan tindak lanjut.
              </p>
            </header>

            {logoutNotice ? (
              <p
                role="status"
                className="mb-5 rounded-lg border border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm text-[#14532D]"
              >
                Anda telah keluar. Silakan masuk kembali.
              </p>
            ) : null}

            <LoginForm nextPath={nextPath} />

            <Link
              href="/lapor"
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D1E0EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#25364A] transition-colors hover:bg-[#E7F2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00507D]"
            >
              <span aria-hidden="true">←</span>
              Kembali ke portal warga
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
