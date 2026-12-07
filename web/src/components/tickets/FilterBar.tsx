"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { buttonClass, inputClass, labelClass, selectClass } from "@/lib/ui";
import {
  KATEGORI_LABELS,
  KATEGORI_TAMPILAN,
  MODA_LABELS,
  MODA_TAMPILAN,
  PRIORITAS_LABELS,
  PRIORITAS_TAMPILAN,
  SORT_LABELS,
  STATUS_LABELS,
  STATUS_TAMPILAN,
  SUMBER_LABELS,
  SUMBER_TAMPILAN,
  type TicketListFilters,
} from "@/types/ticket";

const SORT_TAMPILAN: Record<(typeof SORT_LABELS)[number], string> = {
  terbaru: "Terbaru",
  terlama: "Terlama",
  diperbarui: "Baru diperbarui",
};

interface ActiveChip {
  key: keyof TicketListFilters;
  label: string;
}

export function FilterBar({ filters, total }: { filters: TicketListFilters; total: number }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(filters.q);
  const [showFilters, setShowFilters] = useState(false);

  const currentQuery = searchParams.toString();

  function replaceParam(key: string, value: string, resetPage = true) {
    const params = new URLSearchParams(currentQuery);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (resetPage) {
      params.delete("page");
    }
    const query = params.toString();
    router.replace(query ? `/tickets?${query}` : "/tickets", { scroll: false });
  }

  useEffect(() => {
    setSearch(filters.q);
  }, [filters.q]);

  useEffect(() => {
    if (search === filters.q) {
      return;
    }
    const timer = setTimeout(() => {
      replaceParam("q", search.trim());
    }, 350);
    return () => clearTimeout(timer);
    // replaceParam bergantung pada query saat ini; sengaja hanya bereaksi pada input pencarian.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filters.q]);

  const activeChips = useMemo(() => {
    const chips: ActiveChip[] = [];
    if (filters.q) chips.push({ key: "q", label: `Cari: “${filters.q}”` });
    if (filters.status) chips.push({ key: "status", label: `Status: ${STATUS_TAMPILAN[filters.status as keyof typeof STATUS_TAMPILAN]}` });
    if (filters.kategori) chips.push({ key: "kategori", label: `Kategori: ${KATEGORI_TAMPILAN[filters.kategori as keyof typeof KATEGORI_TAMPILAN]}` });
    if (filters.prioritas) chips.push({ key: "prioritas", label: `Prioritas: ${PRIORITAS_TAMPILAN[filters.prioritas as keyof typeof PRIORITAS_TAMPILAN]}` });
    if (filters.moda) chips.push({ key: "moda", label: `Moda: ${MODA_TAMPILAN[filters.moda as keyof typeof MODA_TAMPILAN]}` });
    if (filters.sumber) chips.push({ key: "sumber", label: `Sumber: ${SUMBER_TAMPILAN[filters.sumber as keyof typeof SUMBER_TAMPILAN]}` });
    if (filters.dari || filters.sampai) {
      chips.push({
        key: "dari",
        label: `Tanggal: ${filters.dari || "awal"} – ${filters.sampai || "akhir"}`,
      });
    }
    if (filters.review === "needed") chips.push({ key: "review", label: "Perlu review" });
    return chips;
  }, [filters]);

  function removeChip(key: keyof TicketListFilters) {
    if (key === "dari") {
      const params = new URLSearchParams(currentQuery);
      params.delete("dari");
      params.delete("sampai");
      params.delete("page");
      const query = params.toString();
      router.replace(query ? `/tickets?${query}` : "/tickets", { scroll: false });
      return;
    }
    replaceParam(key, "");
  }

  return (
    <div className="mb-4 rounded-lg border border-line bg-surface p-3 shadow-xs sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="ticket-search" className={labelClass}>
            Cari tiket
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
            >
              ⌕
            </span>
            <input
              id="ticket-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari kode atau isi keluhan…"
              className={`${inputClass} pl-9`}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-36">
            <label htmlFor="ticket-sort" className={labelClass}>
              Urutkan
            </label>
            <select
              id="ticket-sort"
              value={filters.sort}
              onChange={(event) => replaceParam("sort", event.target.value)}
              className={selectClass}
            >
              {SORT_LABELS.map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_TAMPILAN[sort]}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-28">
            <label htmlFor="ticket-per-page" className={labelClass}>
              Tampilkan
            </label>
            <select
              id="ticket-per-page"
              value={String(filters.perPage)}
              onChange={(event) => replaceParam("perPage", event.target.value)}
              className={selectClass}
            >
              {[10, 20, 50].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((value) => !value)}
            className={buttonClass({ variant: "secondary", className: "lg:hidden" })}
            aria-expanded={showFilters}
            aria-controls="ticket-filter-panel"
          >
            {showFilters ? "Tutup filter" : "Filter"}
          </button>
          <button
            type="button"
            onClick={() => router.replace("/tickets", { scroll: false })}
            className={buttonClass({ variant: "ghost" })}
          >
            Reset
          </button>
        </div>
      </div>

      <div
        id="ticket-filter-panel"
        className={`${showFilters ? "grid" : "hidden"} mt-4 grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid lg:grid-cols-4 xl:grid-cols-7`}
      >
        <div>
          <label htmlFor="filter-status" className={labelClass}>
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(event) => replaceParam("status", event.target.value)}
            className={selectClass}
          >
            <option value="">Semua status</option>
            {STATUS_LABELS.map((status) => (
              <option key={status} value={status}>
                {STATUS_TAMPILAN[status]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-kategori" className={labelClass}>
            Kategori
          </label>
          <select
            id="filter-kategori"
            value={filters.kategori}
            onChange={(event) => replaceParam("kategori", event.target.value)}
            className={selectClass}
          >
            <option value="">Semua kategori</option>
            {KATEGORI_LABELS.map((kategori) => (
              <option key={kategori} value={kategori}>
                {KATEGORI_TAMPILAN[kategori]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-prioritas" className={labelClass}>
            Prioritas final
          </label>
          <select
            id="filter-prioritas"
            value={filters.prioritas}
            onChange={(event) => replaceParam("prioritas", event.target.value)}
            className={selectClass}
          >
            <option value="">Semua prioritas</option>
            {PRIORITAS_LABELS.map((prioritas) => (
              <option key={prioritas} value={prioritas}>
                {PRIORITAS_TAMPILAN[prioritas]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-moda" className={labelClass}>
            Moda
          </label>
          <select
            id="filter-moda"
            value={filters.moda}
            onChange={(event) => replaceParam("moda", event.target.value)}
            className={selectClass}
          >
            <option value="">Semua moda</option>
            {MODA_LABELS.map((moda) => (
              <option key={moda} value={moda}>
                {MODA_TAMPILAN[moda]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-sumber" className={labelClass}>
            Sumber
          </label>
          <select
            id="filter-sumber"
            value={filters.sumber}
            onChange={(event) => replaceParam("sumber", event.target.value)}
            className={selectClass}
          >
            <option value="">Semua sumber</option>
            {SUMBER_LABELS.map((sumber) => (
              <option key={sumber} value={sumber}>
                {SUMBER_TAMPILAN[sumber]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-dari" className={labelClass}>
            Dari tanggal
          </label>
          <input
            id="filter-dari"
            type="date"
            value={filters.dari}
            onChange={(event) => replaceParam("dari", event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-sampai" className={labelClass}>
            Sampai tanggal
          </label>
          <input
            id="filter-sampai"
            type="date"
            value={filters.sampai}
            onChange={(event) => replaceParam("sampai", event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
        <span className="text-caption text-ink-muted">
          {total} tiket ditemukan
        </span>
        {activeChips.map((chip) => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-1 text-caption text-ink-muted"
          >
            {chip.label}
            <button
              type="button"
              onClick={() => removeChip(chip.key)}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-ink-subtle hover:bg-line hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              aria-label={`Hapus filter ${chip.label}`}
            >
              <span aria-hidden="true">×</span>
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
