"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { buttonClass } from "@/lib/ui";
import { PERAN_NAMA, type SessionUser } from "@/types/auth";

interface NavItem {
  href: string;
  label: string;
  adminOnly?: boolean;
  icon: ReactNode;
}

const iconClass = "h-5 w-5 shrink-0";

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: "/tickets",
    label: "Tiket",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" />
        <path d="M9 6v12" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    href: "/analisis",
    label: "Analisis",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <path d="M4 19V5M4 19h16" strokeLinecap="round" />
        <path d="M8 15l3-4 3 2 4-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    href: "/laporan",
    label: "Laporan",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <path d="M7 3h7l4 4v14H7z" strokeLinejoin="round" />
        <path d="M14 3v5h5M10 12h5M10 16h5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/pengaturan",
    label: "Pengaturan",
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={iconClass} aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.1.4.34.75.66 1 .3.22.67.35 1.05.38H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51.62Z" />
      </svg>
    ),
  },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="lapoin-brand-mark flex h-10 w-10 items-center justify-center rounded-[10px] bg-brand-100 text-sm font-black text-ink"
      >
        LI!
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-black tracking-tight text-ink">LapoIN!</span>
        <span className="block text-caption text-ink-muted">Posko transportasi</span>
      </span>
    </div>
  );
}

function NavLinks({
  user,
  pathname,
  onNavigate,
}: {
  user: SessionUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navigasi utama" className="mt-6 space-y-1">
      {NAV_ITEMS.filter((item) => !item.adminOnly || user.peran === "admin").map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 ${
              active
                ? "border-l-2 border-ink bg-brand-100 text-ink"
                : "border-l-2 border-transparent text-ink-muted hover:bg-brand-50 hover:text-ink"
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserCard({ user }: { user: SessionUser }) {
  return (
    <div className="rounded-lg border border-line bg-surface-muted p-3">
      <p className="truncate text-body-sm font-semibold text-ink">{user.nama}</p>
      <p className="text-caption text-ink-muted">{PERAN_NAMA[user.peran]}</p>
    </div>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    function updateClock() {
      setClock(
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date()),
      );
    }
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login?logout=1");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="skip-link sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
      >
        Lewati ke konten
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col border-r border-line bg-[#FFFDF6] px-4 py-5 lg:flex print:hidden">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavLinks user={user} pathname={pathname} />
        </div>
        <div className="space-y-3 border-t border-line pt-4">
          <UserCard user={user} />
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className={buttonClass({ variant: "secondary", fullWidth: true })}
          >
            {loggingOut ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="presentation">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            id="mobile-navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface px-4 py-5 shadow-lg animate-fade-in"
            aria-label="Menu navigasi"
          >
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavLinks user={user} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="space-y-3 border-t border-line pt-4">
              <UserCard user={user} />
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className={buttonClass({ variant: "secondary", fullWidth: true })}
              >
                {loggingOut ? "Keluar…" : "Keluar"}
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-sidebar">
        <header className="sticky top-0 z-20 flex h-topbar items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="mobile-navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 lg:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
            <span className="truncate text-body-sm font-black text-ink lg:hidden">
              LapoIN!
            </span>
            <span className="hidden lg:inline" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className="inline-flex min-w-[88px] items-center justify-center rounded-full border border-line bg-white px-3 py-1.5 tabular-nums text-caption font-semibold text-ink"
              aria-label={`Jam WIB ${clock}`}
            >
              {clock || "--:--:--"} WIB
            </span>
            <span className="max-w-32 truncate text-body-sm font-medium text-ink">{user.nama}</span>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-container px-4 py-6 sm:px-6 lg:py-8"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
