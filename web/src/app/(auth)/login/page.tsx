import type { Metadata } from "next";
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
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-lg font-bold text-white shadow-sm"
          >
            AI
          </span>
          <h1 className="mt-4 text-display font-bold tracking-tight text-ink">AI Ticket</h1>
          <p className="mt-1 text-body-sm text-ink-muted">
            Customer Service &amp; Ticket Management
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <h2 className="text-h2 font-semibold text-ink">Masuk ke akun</h2>
          <p className="mt-1 text-body-sm text-ink-muted">
            Halaman ini khusus admin layanan. Warga tidak perlu login untuk mengirim keluhan.
          </p>

          {logoutNotice ? (
            <p
              role="status"
              className="mt-4 rounded-md border border-feedback-success/30 bg-feedback-success-soft px-3 py-2 text-body-sm text-feedback-success"
            >
              Anda telah keluar. Silakan masuk kembali.
            </p>
          ) : null}

          <LoginForm nextPath={nextPath} />
        </div>

        <div className="mt-4 rounded-lg border border-line bg-surface-muted p-4 text-caption text-ink-muted">
          <p className="font-semibold text-ink">Akun demo</p>
          <p className="mt-1">
            <span className="font-mono">admin@demo.local</span> (admin)
          </p>
          <p className="mt-1">Password akun demo tercantum di README proyek.</p>
          <p className="mt-1">
            Ingin mengirim keluhan? Kembali ke{" "}
            <a href="/" className="font-medium text-brand-700 hover:underline">
              beranda publik
            </a>
            .
          </p>
        </div>

        <p className="mt-6 text-center text-caption text-ink-subtle">
          Prioritas hasil AI hanya saran. Admin menetapkan nilai final.
        </p>
      </div>
    </main>
  );
}
