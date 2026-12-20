import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/lib/ui";

export const dynamic = "force-dynamic";

const navLinkClass =
  "inline-flex min-h-9 items-center rounded-md px-3 py-1.5 text-label text-ink-muted transition-colors duration-140 ease-standard hover:bg-surface-tint hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Lewati ke konten
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex w-full max-w-container flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
          >
            <BrandMark subtitle="Posko Transportasi Warga" />
          </Link>
          <nav aria-label="Navigasi publik" className="flex flex-wrap items-center gap-1 sm:gap-2">
            <Link href="/keluhan" className={navLinkClass}>
              Sampaikan Keluhan
            </Link>
            <Link href="/cek-status" className={navLinkClass}>
              Cek Status
            </Link>
            <Link href="/login" className={buttonClass({ variant: "secondary", size: "sm" })}>
              <Icon name="lock" size={16} />
              Login Admin
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="konten"
        className="mx-auto w-full max-w-container flex-1 px-4 py-8 sm:px-6 sm:py-12"
      >
        {children}
      </main>

      <footer className="border-t border-line bg-surface-muted">
        <div className="mx-auto flex w-full max-w-container flex-col gap-2 px-4 py-6 text-caption text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <span className="font-display font-bold text-brand-700">laporIN!</span> · Portal
            keluhan transportasi publik.
          </p>
          <p>Jangan mencantumkan data pribadi sensitif. Seluruh data demo bersifat fiktif.</p>
        </div>
      </footer>
    </div>
  );
}
