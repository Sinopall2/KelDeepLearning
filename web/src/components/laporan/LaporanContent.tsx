"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { CategoryDistributionChart } from "@/components/charts/CategoryDistributionChart";
import { ChartCard } from "@/components/charts/ChartCard";
import { PriorityChart } from "@/components/charts/PriorityChart";
import { Alert } from "@/components/ui/Alert";
import { buttonClass, cardClass, inputClass, labelClass } from "@/lib/ui";
import type { EvaluasiModel, LaporanKualitas, LaporanSummary, LaporanVolume, VolumeItem } from "@/lib/laporan";
import type { DashboardDistribusiItem } from "@/lib/dashboard";

const SESSION_ERROR = "__SESSION_EXPIRED__";
const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_TIME_ZONE = "Asia/Jakarta";

async function fetchLaporanJson<T>(url: string): Promise<T> {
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
    throw new Error(payload?.error?.message ?? "Gagal memuat data laporan.");
  }

  return payload as T;
}

function toWibDateInputValue(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function defaultRange(): { dari: string; sampai: string } {
  const now = new Date();
  const wibNow = new Date(
    Date.UTC(
      Number(new Intl.DateTimeFormat("en-CA", { timeZone: WIB_TIME_ZONE, year: "numeric" }).format(now).slice(0, 4)),
      Number(new Intl.DateTimeFormat("en-CA", { timeZone: WIB_TIME_ZONE, month: "2-digit" }).format(now).slice(0, 2)) - 1,
      Number(new Intl.DateTimeFormat("en-CA", { timeZone: WIB_TIME_ZONE, day: "2-digit" }).format(now).slice(0, 2)),
    ) + 7 * 60 * 60 * 1000,
  );
  const dari = toWibDateInputValue(new Date(wibNow.getTime() - 30 * DAY_MS));
  const sampai = toWibDateInputValue(new Date(wibNow.getTime()));
  return { dari, sampai };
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

function totalOf(items: Array<{ total: number }>): number {
  return items.reduce((sum, item) => sum + item.total, 0);
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#C0C7D1] bg-white p-5 sm:p-6">
        <div className="h-10 w-full animate-pulse rounded-lg bg-[#E7F2FF]" />
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="min-h-36 rounded-xl border border-[#C0C7D1] bg-white p-5"
              aria-hidden="true"
            >
              <div className="h-4 w-2/3 animate-pulse rounded-full bg-[#E7F2FF]" />
              <div className="mt-5 h-9 w-20 animate-pulse rounded-full bg-[#E7F2FF]" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className={`${cardClass} p-5 sm:p-6`} aria-hidden="true">
            <div className="h-7 w-44 animate-pulse rounded-full bg-surface-muted" />
            <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-surface-muted" />
            <div className="mt-6 h-[260px] w-full animate-pulse rounded-lg bg-surface-muted" />
          </div>
        ))}
      </div>
      <div className={`${cardClass} p-5 sm:p-6`} aria-hidden="true">
        <div className="h-7 w-44 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 h-60 w-full animate-pulse rounded-lg bg-surface-muted" />
      </div>
    </div>
  );
}

function ModaVolumeList({ items }: { items: VolumeItem[] }) {
  if (items.length === 0) {
    return <p className="text-body-sm text-ink-muted">Belum ada tiket pada rentang ini.</p>;
  }
  const max = Math.max(1, ...items.map((item) => item.total));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-body-sm font-medium text-ink">{item.nama}</span>
            <span className="font-mono text-caption tabular-nums text-ink-muted">
              {item.total}
            </span>
          </div>
          <div
            className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E7F2FF]"
            role="progressbar"
            aria-label={`Volume ${item.nama}`}
            aria-valuenow={item.total}
            aria-valuemin={0}
            aria-valuemax={max}
          >
            <div
              className="h-full rounded-full bg-[#0369A1]"
              style={{ width: `${Math.max(2, (item.total / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LaporanContent({
  initialDari = "",
  initialSampai = "",
}: {
  initialDari?: string;
  initialSampai?: string;
}) {
  const router = useRouter();
  const defaultValues = defaultRange();
  const [dari, setDari] = useState(initialDari || defaultValues.dari);
  const [sampai, setSampai] = useState(initialSampai || defaultValues.sampai);
  const [summary, setSummary] = useState<LaporanSummary | null>(null);
  const [volume, setVolume] = useState<LaporanVolume | null>(null);
  const [kualitas, setKualitas] = useState<LaporanKualitas | null>(null);
  const [evaluasi, setEvaluasi] = useState<EvaluasiModel | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLaporan = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    const params = new URLSearchParams({ dari, sampai });
    const query = params.toString();
    try {
      const [summaryData, volumeData, kualitasData, evaluasiData] = await Promise.all([
        fetchLaporanJson<LaporanSummary>(`/api/laporan/summary?${query}`),
        fetchLaporanJson<LaporanVolume>(`/api/laporan/volume?${query}`),
        fetchLaporanJson<LaporanKualitas>(`/api/laporan/kualitas`),
        fetchLaporanJson<EvaluasiModel>(`/api/laporan/evaluasi`),
      ]);
      setSummary(summaryData);
      setVolume(volumeData);
      setKualitas(kualitasData);
      setEvaluasi(evaluasiData);
    } catch (err) {
      if (err instanceof Error && err.message === SESSION_ERROR) {
        router.replace("/login?next=/laporan");
        return;
      }
      setError("Gagal memuat data laporan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }, [dari, router, sampai]);

  useEffect(() => {
    void loadLaporan();
  }, [loadLaporan]);

  async function handleExportCsv(): Promise<void> {
    setIsExporting(true);
    setError(null);
    try {
      const response = await fetch(`/api/laporan/export?dari=${dari}&sampai=${sampai}`, {
        cache: "no-store",
      });
      if (response.status === 401) {
        throw new Error(SESSION_ERROR);
      }
      if (!response.ok) {
        throw new Error("Gagal mengekspor data laporan.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `laporan-tiket-${dari}-${sampai}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err instanceof Error && err.message === SESSION_ERROR) {
        router.replace("/login?next=/laporan");
        return;
      }
      setError("Gagal mengekspor data laporan. Silakan coba lagi.");
    } finally {
      setIsExporting(false);
    }
  }
  if (error) {
    return (
      <div className={`${cardClass} p-6`}>
        <Alert tone="danger" title="Gagal memuat data">
          <p>{error}</p>
        </Alert>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void loadLaporan()}
            className={buttonClass({ variant: "secondary" })}
          >
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  if (isLoading || !summary || !volume || !kualitas) {
    return <DashboardSkeleton />;
  }

  const kategoriTotal = totalOf(volume.kategori);
  const prioritasTotal = totalOf(volume.prioritas);
  const kategoriSummary =
    kategoriTotal > 0
      ? `${kategoriTotal} tiket dikelompokkan sesuai kategori akhir pada rentang ini.`
      : "Belum ada tiket pada rentang ini.";

  const prioritasSummary =
    prioritasTotal > 0
      ? `${prioritasTotal} tiket dikelompokkan sesuai prioritas akhir pada rentang ini.`
      : "Belum ada tiket pada rentang ini.";
  const persenReview = kualitas.direviewPersen;
  const progressReview = persenReview === null ? 0 : Math.min(100, Math.max(0, persenReview));

  return (
    <div className="space-y-6">
      <section
        className="flex flex-col gap-4 rounded-xl border border-[#C0C7D1] bg-white p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5"
        aria-label="Filter rentang tanggal laporan"
      >
        <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="laporan-dari" className={labelClass}>
                Dari
              </label>
              <input
                id="laporan-dari"
                type="date"
                value={dari}
                onChange={(event) => setDari(event.target.value)}
                className={`${inputClass} bg-[#F4FAFF] font-mono text-caption`}
              />
            </div>
            <div>
              <label htmlFor="laporan-sampai" className={labelClass}>
                Sampai
              </label>
              <input
                id="laporan-sampai"
                type="date"
                value={sampai}
                onChange={(event) => setSampai(event.target.value)}
                className={`${inputClass} bg-[#F4FAFF] font-mono text-caption`}
              />
            </div>
            <button
              type="button"
              onClick={() => void loadLaporan()}
              className={buttonClass({
                className: "bg-[#00507D] text-white hover:bg-[#0369A1] active:bg-[#003352]",
              })}
            >
              Terapkan
            </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[#E7F2FF] px-3 text-caption font-medium tabular-nums text-[#003352]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
              <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" strokeLinecap="round" />
            </svg>
            <span>{dari || "—"} s.d. {sampai || "—"}</span>
          </span>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={isExporting}
            className={buttonClass({
              variant: "secondary",
              className: "border-[#C0C7D1] bg-[#FFF1B9] text-[#393000] hover:bg-[#FCDF46]",
            })}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <path d="M12 3v11m0 0 4-4m-4 4-4-4M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {isExporting ? "Mengekspor…" : "Ekspor CSV"}
          </button>
        </div>
      </section>

      <section aria-labelledby="laporan-summary-title">
        <h2 id="laporan-summary-title" className="sr-only">
          Ringkasan laporan
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total tiket",
              value: summary.total,
              note: `Rentang ${summary.dari} s.d. ${summary.sampai}`,
              icon: "ticket",
              tone: "blue",
            },
            {
              label: "Tiket selesai",
              value: summary.selesai,
              note: "Penanganan tuntas",
              icon: "check",
              tone: "green",
            },
            {
              label: "Tiket ditolak",
              value: summary.ditolak,
              note: "Penolakan",
              icon: "close",
              tone: "red",
            },
            {
              label: "Waktu rata-rata",
              value: formatDurationWib(summary.rataRataWaktuPenyelesaianMenit),
              note: "Rata-rata dari tiket selesai",
              icon: "clock",
              tone: "yellow",
            },
          ].map((item) => (
            <article
              key={item.label}
              className={`flex min-h-36 flex-col justify-between gap-5 rounded-xl border border-[#C0C7D1] p-5 sm:p-6 ${
                item.tone === "yellow"
                  ? "bg-[#FFF1B9] text-[#393000]"
                  : item.tone === "green"
                    ? "bg-[#DCFCE7] text-[#14532D]"
                    : item.tone === "red"
                      ? "bg-[#FFDAD6] text-[#93000A]"
                      : "bg-white text-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-body-sm font-semibold opacity-80">{item.label}</h3>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    item.tone === "blue"
                      ? "bg-[#E7F2FF] text-[#003352]"
                      : item.tone === "green"
                        ? "bg-white/70"
                        : item.tone === "red"
                          ? "bg-white/70"
                          : "bg-white/80"
                  }`}
                  aria-hidden="true"
                >
                  {item.icon === "ticket" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" />
                      <path d="M9 6v12" strokeDasharray="2 2" />
                    </svg>
                  ) : item.icon === "check" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m8 12 2.5 2.5L16 9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : item.icon === "close" ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m9 9 6 6m0-6-6 6" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </div>
              <div>
                <p className="text-3xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-[2rem]">
                  {item.value}
                </p>
                <p className="mt-1 text-caption opacity-75">{item.note}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Volume per Kategori"
          description="Jumlah tiket per kategori akhir pada rentang terpilih."
          summary={kategoriSummary}
        >
          <CategoryDistributionChart data={volume.kategori as DashboardDistribusiItem[]} />
        </ChartCard>
        <ChartCard
          title="Volume per Prioritas"
          description="Jumlah tiket per prioritas akhir pada rentang terpilih."
          summary={prioritasSummary}
        >
          <PriorityChart data={volume.prioritas as DashboardDistribusiItem[]} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard
          title="Volume per Moda"
          description="Jumlah tiket per moda transportasi pada rentang terpilih."
        >
          <ModaVolumeList items={volume.moda} />
        </ChartCard>
        <ChartCard
          title="Waktu Penyelesaian"
          description="Median waktu penyelesaian tiket pada rentang terpilih."
        >
          <div className="flex h-full flex-col justify-center gap-4">
            <div className="rounded-xl border border-[#C0C7D1] bg-[#E7F2FF] p-5 sm:p-6">
              <p className="text-caption font-semibold uppercase tracking-wide text-[#003352]">
                Median penyelesaian
              </p>
              <p className="mt-2 text-3xl font-extrabold leading-tight tabular-nums text-[#00507D] sm:text-[2rem]">
                {formatDurationWib(summary.medianWaktuPenyelesaianMenit)}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#C0C7D1] pt-3">
                <span className="text-body-sm text-[#003352]">
                  Rata-rata: {formatDurationWib(summary.rataRataWaktuPenyelesaianMenit)}
                </span>
                <span className="text-caption text-[#40474F]">
                  Berdasarkan tiket selesai
                </span>
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      <section
        className={`${cardClass} p-5 sm:p-6`}
        aria-labelledby="laporan-kualitas-title"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="laporan-kualitas-title" className="text-h3 font-bold text-ink">
              Kualitas AI di Produksi
            </h2>
            <p className="mt-1 text-body-sm text-ink-muted">
              Peninjauan hasil AI dan koreksi yang dilakukan petugas.
            </p>
          </div>
          <span className="inline-flex min-h-8 items-center gap-1.5 self-start rounded-full bg-[#FFF1B9] px-3 text-caption font-semibold text-[#393000] sm:self-auto">
            <span aria-hidden="true">AI</span>
            {persenReview === null ? "Belum ada data review" : `${persenReview}% ditinjau petugas`}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Tiket terkait", value: kualitas.total, tone: "plain" },
            { label: "Tiket direview", value: kualitas.direview, tone: "blue" },
            { label: "Koreksi kategori", value: kualitas.koreksiKategori, tone: "plain" },
            { label: "Koreksi prioritas", value: kualitas.koreksiPrioritas, tone: "plain" },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-lg border border-[#C0C7D1] p-4 ${
                item.tone === "blue" ? "bg-[#E7F2FF] text-[#003352]" : "bg-[#F4FAFF] text-ink"
              }`}
            >
              <p className="text-caption font-medium opacity-80">{item.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2">
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-[#E7F2FF]"
            role="progressbar"
            aria-label="Persentase tiket AI yang ditinjau petugas"
            aria-valuenow={progressReview}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-[#00507D] transition-[width] duration-300"
              style={{ width: `${progressReview}%` }}
            />
          </div>
          <p className="text-caption text-ink-muted">
            {persenReview === null
              ? "Belum ada tiket yang ditinjau oleh petugas."
              : `${persenReview}% tiket yang dihasilkan AI ditinjau oleh petugas.`}
          </p>
        </div>
      </section>

      <section
        className={`${cardClass} overflow-hidden`}
        aria-labelledby="laporan-evaluasi-title"
      >
        <header className="flex flex-col gap-3 border-b border-[#C0C7D1] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 id="laporan-evaluasi-title" className="text-h3 font-bold text-ink">
              Evaluasi Model
            </h2>
            <p className="mt-1 text-body-sm text-ink-muted">
              Perbandingan performa model dari dokumen evaluasi.
            </p>
          </div>
          <span className="inline-flex min-h-8 items-center gap-2 self-start rounded-full bg-[#E7F2FF] px-3 text-caption font-semibold text-[#003352] sm:self-auto">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <path d="M4 19V5M4 19h16" strokeLinecap="round" />
              <path d="m8 15 3-4 3 2 4-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Data evaluasi
          </span>
        </header>
        {evaluasi ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-body-sm">
                <caption className="sr-only">Perbandingan performa model evaluasi</caption>
                <thead className="bg-[#E7F2FF] text-caption uppercase tracking-wide text-[#003352]">
                  <tr>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Model</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Accuracy</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Precision Macro</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Recall Macro</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">F1 Macro</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Waktu Inferensi (dtk)</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Ukuran Model (MB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3ED]">
                  {evaluasi.rows.map((row) => (
                    <tr
                      key={`${row.eksperimen}-${row.idEksperimen}-${row.model}`}
                      className="transition-colors hover:bg-[#F4FAFF]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">{row.model}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.accuracy?.toFixed(4) ?? "—"}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.precisionMacro?.toFixed(4) ?? "—"}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.recallMacro?.toFixed(4) ?? "—"}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.f1Macro?.toFixed(4) ?? "—"}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.inferenceTimeSec?.toFixed(2) ?? "—"}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{row.modelSizeMb?.toFixed(2) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-[#DCE3ED] px-5 py-4 text-caption text-ink-subtle sm:px-6">
              {evaluasi.catatan}
            </p>
          </>
        ) : (
          <p className="p-5 text-body-sm text-ink-muted">Belum ada data evaluasi model.</p>
        )}
      </section>
    </div>
  );
}
