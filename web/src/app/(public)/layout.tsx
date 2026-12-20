import Link from "next/link";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Icon } from "@/components/ui/Icon";

export const dynamic = "force-dynamic";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2";

const navLinkClass = `whitespace-nowrap rounded-md px-1 py-1 text-label text-ink-muted transition-colors duration-140 ease-standard hover:text-brand-700 ${focusRing}`;

const NAV = [
  { href: "/#lapor-cepat", label: "Buat laporan" },
  { href: "/#pantauan-rute", label: "Rute & armada" },
  { href: "/#keluhan-terbaru", label: "Laporan terbaru" },
  { href: "/cek-status", label: "Cek status" },
] as const;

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
        <div className="mx-auto flex w-full max-w-container items-center justify-between gap-6 px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/" className={`rounded-md ${focusRing}`}>
            <BrandMark subtitle="Posko Transportasi Warga" />
          </Link>

          <nav aria-label="Navigasi portal" className="hidden items-center gap-6 md:flex">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className={navLinkClass}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className={`hidden min-h-9 items-center gap-1.5 rounded-md px-3 text-label text-ink-muted transition-colors duration-140 ease-standard hover:bg-surface-tint hover:text-ink sm:inline-flex ${focusRing}`}
            >
              <Icon name="lock" size={16} />
              Login Admin
            </Link>
            <Link
              href="/#lapor-cepat"
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-sunbeam-soft px-3 sm:px-4 text-label text-sunbeam-ink transition-[background-color,transform] duration-140 ease-standard hover:bg-sunbeam active:scale-[0.98] ${focusRing}`}
            >
              <Icon name="megaphone" size={18} />
              Lapor sekarang
            </Link>
          </div>
        </div>

        <nav
          aria-label="Navigasi portal (seluler)"
          className="mx-auto flex max-w-container gap-5 overflow-x-auto border-t border-line px-4 py-2 md:hidden"
        >
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={navLinkClass}>
              {item.label}
            </Link>
          ))}
          <Link href="/login" className={`${navLinkClass} sm:hidden`}>
            Login Admin
          </Link>
        </nav>
      </header>

      <main
        id="konten"
        className="mx-auto w-full max-w-container flex-1 px-4 py-8 sm:px-6 sm:py-section"
      >
        {children}
      </main>

      <footer className="border-t border-line bg-surface-tint">
        <div className="mx-auto flex w-full max-w-container flex-col gap-2 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-body-md text-ink-muted">
            <span className="font-display font-extrabold text-brand-700">laporIN!</span> —
            Layanan terpadu keluhan transportasi publik
          </p>
          <p className="font-mono text-mono-sm text-ink-muted">
            Zona waktu WIB • Data demo bersifat fiktif
          </p>
        </div>
      </footer>
    </div>
  );
}
