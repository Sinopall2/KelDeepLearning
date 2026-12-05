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
    <div>
      <div className="rounded-lg border border-line bg-surface p-4 shadow-xs">
        <div className="h-7 w-40 animate-pulse rounded-full bg-surface-muted" />
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-lg border border-line bg-surface-muted p-4" aria-hidden="true">
              <div className="h-3 w-2/3 animate-pulse rounded-full bg-surface" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded-full bg-surface" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className={`${cardClass} p-4 shadow-xs sm:p-5`} aria-hidden="true">
            <div className="h-7 w-44 animate-pulse rounded-full bg-surface-muted" />
            <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-surface-muted" />
            <div className="mt-6 h-[280px] w-full animate-pulse rounded-lg bg-surface-muted" />
          </div>
        ))}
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
            <span className="text-body-sm text-ink">{item.nama}</span>
            <span className="font-mono text-caption tabular-nums text-ink-muted">{item.total}</span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-brand-600"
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
      <div className={`${cardClass} p-6 shadow-xs`}>
        <Alert tone="danger" title="Gagal memuat data">
          <p>{error}</p>
        </Alert>
        <div className="mt-4">
          <button type="button" onClick={() => void loadLaporan()} className={buttonClass({ variant: "secondary" })}>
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

  return (
    <div>
      <div className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="laporan-dari" className={labelClass}>
                Dari
              </label>
              <input
                id="laporan-dari"
                type="date"
                value={dari}
                onChange={(event) => setDari(event.target.value)}
                className={inputClass}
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
                className={inputClass}
              />
            </div>
            <button type="button" onClick={() => void loadLaporan()} className={buttonClass({ variant: "secondary" })}>
              Terapkan
            </button>
          </div>
          <button type="button" onClick={() => void handleExportCsv()} disabled={isExporting} className={buttonClass({ variant: "secondary" })}>
            {isExporting ? "Mengekspor…" : "Ekspor CSV"}
          </button>
        </div>
      </div>

      <section className="mt-6" aria-labelledby="laporan-summary-title">
        <h2 id="laporan-summary-title" className="sr-only">
          Ringkasan laporan
        </h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className={`${cardClass} p-4 shadow-xs`}>
            <dt className="text-caption font-medium text-ink-muted">Total tiket</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{summary.total}</dd>
            <p className="mt-1 text-caption text-ink-subtle">Rentang {summary.dari} s.d. {summary.sampai}</p>
          </div>
          <div className={`${cardClass} p-4 shadow-xs`}>
            <dt className="text-caption font-medium text-ink-muted">Tiket selesai</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{summary.selesai}</dd>
            <p className="mt-1 text-caption text-ink-subtle">Penanganan tuntas</p>
          </div>
          <div className={`${cardClass} p-4 shadow-xs`}>
            <dt className="text-caption font-medium text-ink-muted">Tiket ditolak</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{summary.ditolak}</dd>
            <p className="mt-1 text-caption text-ink-subtle">Penolakan</p>
          </div>
          <div className={`${cardClass} p-4 shadow-xs`}>
            <dt className="text-caption font-medium text-ink-muted">Rata-rata waktu penyelesaian</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">
              {formatDurationWib(summary.rataRataWaktuPenyelesaianMenit)}
            </dd>
            <p className="mt-1 text-caption text-ink-subtle">Rata-rata dari tiket selesai</p>
          </div>
        </dl>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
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

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ChartCard title="Volume per Moda" description="Jumlah tiket per moda transportasi pada rentang terpilih.">
          <ModaVolumeList items={volume.moda} />
        </ChartCard>
        <ChartCard
          title="Waktu Penyelesaian"
          description="Median waktu penyelesaian tiket pada rentang terpilih."
        >
          <div className="flex h-full flex-col items-start justify-center">
            <p className="text-display font-bold tabular-nums text-ink">
              {formatDurationWib(summary.medianWaktuPenyelesaianMenit)}
            </p>
            <p className="mt-2 text-body-sm text-ink-muted">
              Rata-rata: {formatDurationWib(summary.rataRataWaktuPenyelesaianMenit)}
            </p>
            <p className="mt-1 text-caption text-ink-subtle">Dari tiket dengan status selesai.</p>
          </div>
        </ChartCard>
      </div>

      <section
        className={`${cardClass} mt-6 p-4 shadow-xs sm:p-5`}
        aria-labelledby="laporan-kualitas-title"
      >
        <h2 id="laporan-kualitas-title" className="text-h2 font-semibold text-ink">
          Kualitas AI di Produksi
        </h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Peninjauan hasil AI dan koreksi yang dilakukan petugas.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div>
            <dt className="text-caption font-medium text-ink-muted">Tiket terkait</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{kualitas?.total ?? 0}</dd>
          </div>
          <div>
            <dt className="text-caption font-medium text-ink-muted">Tiket direview</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{kualitas?.direview ?? 0}</dd>
          </div>
          <div>
            <dt className="text-caption font-medium text-ink-muted">Koreksi kategori</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">
              {kualitas?.koreksiKategori ?? 0}
            </dd>
          </div>
          <div>
            <dt className="text-caption font-medium text-ink-muted">Koreksi prioritas</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">
              {kualitas?.koreksiPrioritas ?? 0}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-caption text-ink-subtle">
          {kualitas?.direviewPersen !== null && kualitas
            ? `${kualitas.direviewPersen}% tiket yang dihasilkan AI ditinjau oleh petugas.`
            : "Belum ada tiket yang ditinjau oleh petugas."}
        </p>
      </section>

      <section
        className={`${cardClass} mt-6 p-4 shadow-xs sm:p-5`}
        aria-labelledby="laporan-evaluasi-title"
      >
        <h2 id="laporan-evaluasi-title" className="text-h2 font-semibold text-ink">
          Evaluasi Model
        </h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Perbandingan performa model dari dokumen evaluasi.
        </p>
        {evaluasi ? (
          <>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-body-sm">
                <caption className="sr-only">Perbandingan performa model evaluasi</caption>
                <thead className="bg-surface-muted text-caption uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">Model</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Accuracy</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Precision Macro</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Recall Macro</th>
                    <th scope="col" className="px-3 py-2 font-semibold">F1 Macro</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Waktu Inferensi (dtk)</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Ukuran Model (MB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {evaluasi.rows.map((row) => (
                    <tr key={`${row.eksperimen}-${row.idEksperimen}-${row.model}`} className="hover:bg-surface-muted/70">
                      <td className="px-3 py-2">{row.model}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.accuracy?.toFixed(4) ?? "—"}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.precisionMacro?.toFixed(4) ?? "—"}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.recallMacro?.toFixed(4) ?? "—"}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.f1Macro?.toFixed(4) ?? "—"}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.inferenceTimeSec?.toFixed(2) ?? "—"}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{row.modelSizeMb?.toFixed(2) ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-caption text-ink-subtle">{evaluasi.catatan}</p>
          </>
        ) : (
          <p className="mt-4 text-body-sm text-ink-muted">Belum ada data evaluasi model.</p>
        )}
      </section>
    </div>
  );
}
