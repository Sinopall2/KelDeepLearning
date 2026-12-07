import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/tickets/FilterBar";
import { TicketTable } from "@/components/tickets/TicketTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { buttonClass } from "@/lib/ui";
import { getActiveConfidenceThreshold } from "@/lib/settings";
import { listTickets, parseTicketFilters } from "@/lib/tickets";

export const metadata: Metadata = {
  title: "Tiket",
};

export const dynamic = "force-dynamic";

interface TicketsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function buildQuery(filters: ReturnType<typeof parseTicketFilters>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.kategori) params.set("kategori", filters.kategori);
  if (filters.prioritas) params.set("prioritas", filters.prioritas);
  if (filters.moda) params.set("moda", filters.moda);
  if (filters.sumber) params.set("sumber", filters.sumber);
  if (filters.dari) params.set("dari", filters.dari);
  if (filters.sampai) params.set("sampai", filters.sampai);
  if (filters.review) params.set("review", filters.review);
  if (filters.sort !== "terbaru") params.set("sort", filters.sort);
  if (filters.perPage !== 10) params.set("perPage", String(filters.perPage));
  return params.toString();
}

export default async function TicketsPage({ searchParams }: TicketsPageProps) {
  const params = await searchParams;
  const filters = parseTicketFilters(params);
  const result = await listTickets(filters);
  const threshold = await getActiveConfidenceThreshold();
  const query = buildQuery(filters);
  const hasFilters = Boolean(
    filters.q ||
      filters.status ||
      filters.kategori ||
      filters.prioritas ||
      filters.moda ||
      filters.sumber ||
      filters.dari ||
      filters.sampai ||
      filters.review,
  );

  return (
    <div>
      <PageHeader
        title="Tiket"
        description={`${result.total} tiket ditemukan${
          result.total > 0 ? ` · halaman ${result.page} dari ${result.totalPages}` : ""
        }`}
        actions={
          <Link href="/tickets/new" className={buttonClass()}>
            <span aria-hidden="true">+</span> Buat tiket
          </Link>
        }
      />

      <FilterBar filters={filters} total={result.total} />

      {result.items.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface shadow-xs">
          <EmptyState
            title={hasFilters ? "Tidak ada tiket yang cocok" : "Belum ada tiket"}
            description={
              hasFilters
                ? "Coba ubah kata kunci, filter, atau rentang tanggal. Filter aktif dapat dihapus satu per satu."
                : "Tiket keluhan yang masuk akan tampil di sini. Mulai dengan membuat tiket pertama."
            }
            icon={<span aria-hidden="true">⌕</span>}
            action={
              hasFilters ? (
                <>
                  <Link href="/tickets" className={buttonClass({ variant: "secondary" })}>
                    Reset filter
                  </Link>
                  <Link href="/tickets/new" className={buttonClass()}>
                    Buat tiket
                  </Link>
                </>
              ) : (
                <Link href="/tickets/new" className={buttonClass()}>
                  Buat tiket
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-surface p-3 shadow-xs sm:p-4">
          <TicketTable items={result.items} threshold={threshold} />
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            total={result.total}
            perPage={result.perPage}
            query={query}
          />
        </div>
      )}

      <p className="mt-4 text-caption text-ink-subtle">
        Kategori dan prioritas final dipakai di dashboard dan laporan. Sebelum direview,
        prioritas AI ditandai sebagai <strong>Saran AI</strong>.
      </p>
    </div>
  );
}
