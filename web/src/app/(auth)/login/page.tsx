import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/(auth)/login/login-form";
import { BrandMark } from "@/components/ui/BrandMark";
import { Icon } from "@/components/ui/Icon";
import { getSafeNextPath, getSessionUser } from "@/lib/auth";
import { buttonClass, eyebrowClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Masuk",
};

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string | string[]; logout?: string | string[] }>;
}

const ALUR = ["Baru", "Diproses", "Selesai"] as const;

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
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[1.15fr_1fr]">
      <section
        aria-hidden="true"
        className="relative hidden flex-col justify-between overflow-hidden bg-brand-200 bg-grid-sky bg-grid-24 p-10 lg:flex xl:p-14"
      >
        <Link href="/" tabIndex={-1}>
          <BrandMark subtitle="Posko Transportasi" />
        </Link>

        <div className="max-w-lg">
          <span className="inline-flex rounded-full bg-surface px-3 py-1 text-label-sm text-ink shadow-xs">
            Suara warga, respons lebih cepat
          </span>
          <p className="mt-6 font-display text-display-lg text-brand-800 xl:text-[3.5rem] xl:leading-[1.05]">
            Laporan masuk. Solusi bergerak.
          </p>
          <p className="mt-5 max-w-sm text-body-lg text-brand-800/80">
            Kelola keluhan transportasi dalam satu posko yang jelas, ramah, dan terbantu AI.
          </p>
        </div>

        <div className="flex items-end justify-between gap-4">
          <ol className="flex -rotate-1 items-center gap-2 rounded-sm border border-ink bg-sunbeam px-4 py-2 font-mono text-mono-sm uppercase text-sunbeam-ink shadow-sticker">
            {ALUR.map((tahap, index) => (
              <li key={tahap} className="flex items-center gap-2">
                {tahap}
                {index < ALUR.length - 1 ? <Icon name="arrowRight" size={14} /> : null}
              </li>
            ))}
          </ol>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-label-sm text-ink shadow-xs">
            <Icon name="bus" size={14} />
            Posko transportasi
          </span>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-rise-in">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <BrandMark subtitle="Posko Transportasi" />
            </Link>
          </div>

          <p className={eyebrowClass}>Portal admin</p>
          <h1 className="mt-2 text-headline-lg text-ink">Selamat datang!</h1>
          <p className="mt-2 text-body-md text-ink-muted">
            Halaman ini khusus admin layanan. Warga tidak perlu login untuk mengirim keluhan.
          </p>

          {logoutNotice ? (
            <p
              role="status"
              className="mt-5 flex items-center gap-2 rounded-md border border-feedback-success/30 bg-feedback-success-soft px-3 py-2 text-body-sm text-status-selesai"
            >
              <Icon name="checkCircle" size={18} />
              Anda telah keluar. Silakan masuk kembali.
            </p>
          ) : null}

          <LoginForm nextPath={nextPath} />

          <div className="mt-8 border-t border-line pt-6">
            <div className="rounded-lg border border-line bg-surface-tint p-4 text-body-sm text-ink-muted">
              <p className="text-title-md text-ink">Akun demo</p>
              <p className="mt-1">
                <span className="font-mono text-mono">admin@demo.local</span> (admin)
              </p>
              <p className="mt-1">Password akun demo tercantum di README proyek.</p>
            </div>
            <Link
              href="/"
              className={buttonClass({ variant: "secondary", size: "sm", className: "mt-4" })}
            >
              <Icon name="arrowLeft" size={16} />
              Kembali ke portal warga
            </Link>
          </div>

          <p className="mt-6 text-caption text-ink-subtle">
            Prioritas hasil AI hanya saran. Admin menetapkan nilai final.
          </p>
        </div>
      </section>
    </main>
  );
}
