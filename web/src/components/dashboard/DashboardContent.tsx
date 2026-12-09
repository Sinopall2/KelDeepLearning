"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { StatusBadge } from "@/components/tickets/StatusBadge";
import { CategoryDistributionChart } from "@/components/charts/CategoryDistributionChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { PriorityChart } from "@/components/charts/PriorityChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClass, cardClass } from "@/lib/ui";
import type {
  DashboardDistribusi,
  DashboardDistribusiItem,
  DashboardHighPrioritasItem,
  DashboardSummary,
  DashboardTren,
} from "@/lib/dashboard";
import { formatDateTimeShortWib } from "@/types/ticket";

const SESSION_ERROR = "__SESSION_EXPIRED__";

async function fetchDashboardJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: { message?: string } })
    | null;

  if (response.status === 401) {
    throw new Error(SESSION_ERROR);
  }

  if (!response.ok) {
    throw new Error(payload?.error?.message ?? "Gagal memuat data dashboard.");
  }

  return payload as T;
}

function formatDurationWib(menit: number | null | undefined): string {
  if (menit === null || menit === undefined || !Number.isFinite(menit)) {
    return "—";
  }
  const rounded = Math.round(menit);
  const jam = Math.floor(rounded / 60);
  const sisaMenit = rounded % 60;
  if (jam > 0) {
    return `${jam} jam ${sisaMenit} menit`;
  }
  return `${sisaMenit} menit`;
}

function totalOf(items: DashboardDistribusiItem[]): number {
  return items.reduce((sum, item) => sum + item.total, 0);
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="min-h-36 rounded-xl border border-[#C0C7D1] bg-white p-5"
            aria-hidden="true"
          >
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-[#E7F2FF]" />
            <div className="mt-5 h-9 w-20 animate-pulse rounded-full bg-[#E7F2FF]" />
            <div className="mt-3 h-3 w-4/5 animate-pulse rounded-full bg-[#E7F2FF]" />
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className={`${cardClass} p-5 sm:p-6`} aria-hidden="true">
          <div className="h-7 w-40 animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-6 h-[240px] w-full animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <div className={`${cardClass} p-5 sm:p-6`} aria-hidden="true">
          <div className="h-7 w-44 animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-6 h-[240px] w-full animate-pulse rounded-lg bg-surface-muted" />
        </div>
      </div>

      <div className={`${cardClass} p-5 sm:p-6`} aria-hidden="true">
        <div className="h-7 w-56 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 h-[280px] w-full animate-pulse rounded-lg bg-surface-muted" />
      </div>
    </div>
  );
}

export function DashboardContent() {
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [distribusi, setDistribusi] = useState<DashboardDistribusi | null>(null);
  const [tren, setTren] = useState<DashboardTren | null>(null);
  const [highPrioritas, setHighPrioritas] = useState<DashboardHighPrioritasItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const [summaryData, distribusiData, trenData, highPrioritasData] = await Promise.all([
        fetchDashboardJson<DashboardSummary>("/api/dashboard/summary"),
        fetchDashboardJson<DashboardDistribusi>("/api/dashboard/distribusi"),
        fetchDashboardJson<DashboardTren>("/api/dashboard/tren"),
        fetchDashboardJson<DashboardHighPrioritasItem[]>("/api/dashboard/high-prioritas"),
      ]);
      setSummary(summaryData);
      setDistribusi(distribusiData);
      setTren(trenData);
      setHighPrioritas(highPrioritasData);
    } catch (err) {
      if (err instanceof Error && err.message === SESSION_ERROR) {
        router.replace("/login?next=/dashboard");
        return;
      }
      setError("Gagal memuat data dashboard. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (error) {
    return (
      <div className={`${cardClass} p-6 shadow-xs`}>
        <Alert tone="danger" title="Gagal memuat data">
          <p>{error}</p>
        </Alert>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className={buttonClass({ variant: "secondary" })}
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !summary || !distribusi || !tren || !highPrioritas) {
    return <DashboardSkeleton />;
  }

  const kategoriTotal = totalOf(distribusi.kategori);
  const prioritasTotal = totalOf(distribusi.prioritas);

  const cards = [
    {
      label: "Total tiket",
      value: summary.total,
      href: "/tickets",
      note: "Seluruh tiket tersimpan",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" />
          <path d="M9 6v12" strokeDasharray="2 2" />
        </svg>
      ),
      tone: "plain",
    },
    {
      label: "Tiket baru",
      value: summary.baru,
      href: "/tickets?status=BARU",
      note: "Belum ditangani",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" />
          <path d="M9 6v12" strokeDasharray="2 2" />
          <path d="M14 9v4m0 2v.01" strokeLinecap="round" />
        </svg>
      ),
      tone: "yellow",
    },
    {
      label: "Perlu review",
      value: summary.perluReview,
      href: "/tickets?status=BARU&review=needed",
      note: "Baru dan belum direview",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M12 3.5 21 20H3l9-16.5Z" strokeLinejoin="round" />
          <path d="M12 9v4m0 3v.01" strokeLinecap="round" />
        </svg>
      ),
      tone: "blue",
    },
    {
      label: "Rata-rata selesai",
      value: formatDurationWib(summary.rataRataWaktuPenyelesaianMenit),
      href: "/tickets?status=SELESAI",
      note: "Rata-rata tiket selesai",
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      tone: "plain",
    },
  ];

  return (
    <div className="space-y-6">
      <section aria-labelledby="dashboard-summary-title">
        <h2 id="dashboard-summary-title" className="sr-only">
          Ringkasan tiket
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className={`group flex min-h-36 flex-col justify-between gap-5 rounded-xl border border-[#C0C7D1] p-5 transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 sm:p-6 ${
                card.tone === "yellow"
                  ? "bg-[#FFF1B9] text-[#393000]"
                  : card.tone === "blue"
                    ? "bg-[#E7F2FF] text-[#003352]"
                    : "bg-white text-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-body-sm font-semibold opacity-80">{card.label}</p>
                <span className="transition-transform duration-150 group-hover:scale-105">
                  {card.icon}
                </span>
              </div>
              <div>
                <p className="text-3xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-[2rem]">
                  {card.value}
                </p>
                <p className="mt-1 text-body-sm opacity-75">{card.note}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-2">
        <ChartCard
          title="Distribusi Kategori"
          description="Jumlah tiket per kategori berdasarkan nilai akhir."
          summary={
            kategoriTotal > 0
              ? `${kategoriTotal} tiket dikelompokkan sesuai kategori akhir.`
              : "Belum ada tiket pada periode ini."
          }
        >
          <CategoryDistributionChart data={distribusi.kategori} />
        </ChartCard>
        <ChartCard
          title="Distribusi Prioritas"
          description="Jumlah tiket per prioritas akhir."
          summary={
            prioritasTotal > 0
              ? `${prioritasTotal} tiket dikelompokkan sesuai prioritas akhir.`
              : "Belum ada tiket pada periode ini."
          }
        >
          <PriorityChart data={distribusi.prioritas} />
        </ChartCard>
      </div>

      <ChartCard
        title="Tren Tiket per Hari"
        description="Jumlah tiket baru per hari selama 7 hari terakhir (zona waktu WIB)."
        action={
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            Muat ulang
          </button>
        }
      >
        <TrendChart data={tren.hari} />
      </ChartCard>

      <section
        className={`${cardClass} overflow-hidden`}
        aria-labelledby="dashboard-high-priority-title"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#C0C7D1] px-5 py-4 sm:px-6">
          <h2 id="dashboard-high-priority-title" className="text-h3 font-semibold text-ink">
            Tiket Prioritas HIGH Terbaru
          </h2>
          <Link
            href="/tickets?prioritas=HIGH"
            className="inline-flex min-h-8 items-center text-caption font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
          >
            Lihat semua →
          </Link>
        </div>
        {highPrioritas.length === 0 ? (
          <EmptyState
            icon={<span aria-hidden="true">✦</span>}
            title="Belum ada tiket prioritas HIGH"
            description="Tiket dengan prioritas tinggi akan muncul di sini setelah tiket dibuat atau direkomendasikan AI."
          />
        ) : (
          <ul className="divide-y divide-[#DCE3ED] px-5 sm:px-6">
            {highPrioritas.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  href={`/tickets/${ticket.id}`}
                  className="flex flex-col gap-2 py-4 transition-colors hover:bg-[#F4FAFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-caption font-semibold text-brand-700">
                        {ticket.kode}
                      </span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-body-sm text-ink">{ticket.teks}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <CategoryBadge kategori={ticket.kategoriFinal ?? ticket.kategoriAi} />
                      <PriorityBadge
                        prioritas={ticket.prioritasFinal ?? ticket.prioritasAi ?? "HIGH"}
                        isSaranAi={!ticket.isReviewed && Boolean(ticket.prioritasAi)}
                      />
                    </div>
                  </div>
                  <time
                    dateTime={ticket.createdAt}
                    className="shrink-0 text-caption text-ink-subtle"
                  >
                    {formatDateTimeShortWib(ticket.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
