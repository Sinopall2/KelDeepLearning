import Link from "next/link";
import type { ReactNode } from "react";

import { buttonClass } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-700 text-label font-bold text-white">
              AI
            </span>
            <span className="min-w-0">
              <span className="block text-label font-semibold text-ink">AI Ticket</span>
              <span className="block text-caption text-ink-muted">
                Layanan Keluhan Transportasi
              </span>
            </span>
          </Link>
          <nav aria-label="Navigasi publik" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link
              href="/keluhan"
              className="inline-flex min-h-8 items-center rounded-md px-2.5 py-1.5 text-caption font-medium text-ink-muted hover:bg-surface-muted hover:text-ink sm:text-label"
            >
              Sampaikan Keluhan
            </Link>
            <Link
              href="/cek-status"
              className="inline-flex min-h-8 items-center rounded-md px-2.5 py-1.5 text-caption font-medium text-ink-muted hover:bg-surface-muted hover:text-ink sm:text-label"
            >
              Cek Status
            </Link>
            <Link href="/login" className={buttonClass({ variant: "secondary", size: "sm" })}>
              Login Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">{children}</main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto w-full max-w-5xl px-4 py-4 text-caption text-ink-muted">
          Portal keluhan publik. Jangan mencantumkan data pribadi sensitif. Seluruh data demo
          bersifat fiktif.
        </div>
      </footer>
    </div>
  );
}
