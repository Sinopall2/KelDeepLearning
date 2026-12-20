"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { BrandMark } from "@/components/ui/BrandMark";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PERAN_NAMA, type SessionUser } from "@/types/auth";

interface NavItem {
  href: string;
  label: string;
  adminOnly?: boolean;
  icon: IconName;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/tickets", label: "Tiket", icon: "ticket" },
  { href: "/analisis", label: "Analisis", icon: "sparkles" },
  { href: "/laporan", label: "Laporan", icon: "chart" },
  { href: "/pengaturan", label: "Pengaturan", adminOnly: true, icon: "settings" },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand() {
  return <BrandMark subtitle="Posko Transportasi" size="sm" />;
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
    <nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-1">
      {NAV_ITEMS.filter((item) => !item.adminOnly || user.peran === "admin").map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-md border px-3.5 text-label transition-colors duration-140 ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 ${
              active
                ? "border-line-strong bg-sunbeam-soft text-sunbeam-ink"
                : "border-transparent text-ink-muted hover:bg-surface-tint hover:text-brand-700"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function initials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? "?").concat(parts[1]?.[0] ?? "").toUpperCase();
}

function UserCard({ user }: { user: SessionUser }) {
  return (
    <div className="flex items-center gap-2.5 rounded-md bg-surface-tint p-2.5">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-label-sm text-white"
      >
        {initials(user.nama)}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-label text-ink">{user.nama}</span>
        <span className="block text-label-sm text-ink-muted">{PERAN_NAMA[user.peran]}</span>
      </span>
    </div>
  );
}

function LogoutButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-3 text-label text-ink-muted transition-colors duration-140 ease-standard hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 disabled:opacity-50"
    >
      <Icon name="logout" size={18} />
      {loading ? "Keluar…" : "Keluar"}
    </button>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col border-r border-line bg-surface px-5 py-6 lg:flex print:hidden">
        <Brand />
        <div className="flex-1 overflow-y-auto">
          <NavLinks user={user} pathname={pathname} />
        </div>
        <div className="space-y-2 border-t border-line pt-4">
          <UserCard user={user} />
          <LogoutButton onClick={handleLogout} loading={loggingOut} />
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
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavLinks user={user} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            </div>
            <div className="space-y-2 border-t border-line pt-4">
              <UserCard user={user} />
              <LogoutButton onClick={handleLogout} loading={loggingOut} />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-sidebar">
        <header className="sticky top-0 z-20 flex h-topbar items-center justify-between gap-3 border-b border-line bg-canvas px-4 sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="mobile-navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 lg:hidden"
            >
              <Icon name="menu" />
            </button>
            <span className="truncate font-display text-headline-sm text-brand-700 lg:hidden">
              laporIN!
            </span>
            <span className="hidden text-label text-ink-muted lg:inline">
              Manajemen tiket keluhan transportasi
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-label-sm text-ink sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-feedback-success" aria-hidden="true" />
              {PERAN_NAMA[user.peran]}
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
