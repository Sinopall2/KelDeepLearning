"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon } from "@/components/ui/Icon";
import { Reveal, usePrefersReducedMotion } from "@/components/portal/motion";
import { STATIONS, TransitMap, type RouteKey, type Station } from "@/components/portal/TransitMap";
import type { PortalLaporanItem, PortalModa } from "@/lib/public-ticket";
import {
  formatDateTimeShortWib,
  isKategori,
  isModa,
  isPrioritas,
  isStatus,
  KATEGORI_LABELS,
  KATEGORI_TAMPILAN,
  MODA_TAMPILAN,
  PRIORITAS_TAMPILAN,
  STATUS_TAMPILAN,
  type Kategori,
  type Status,
} from "@/types/ticket";

const chipBase =
  "inline-flex min-h-8 items-center rounded-full px-3.5 py-1.5 text-label-sm transition-[background-color,color,transform] duration-140 ease-standard active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2";
const chipOn = "bg-brand-700 text-white";
const chipOff = "border border-line bg-surface text-ink hover:bg-surface-tint";

const pill = "inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm";

const STATUS_PILL: Record<Status, string> = {
  BARU: "bg-surface-tint text-brand-800",
  DIPROSES: "bg-sunbeam-soft text-sunbeam-ink",
  SELESAI: "bg-feedback-success-soft text-status-selesai",
  DITOLAK: "bg-feedback-danger-soft text-status-ditolak",
};

const RUTE: Array<{ key: PortalModa; judul: string; pendek: string }> = [
  { key: "BUS", judul: "Bus kota", pendek: "Bus kota" },
  { key: "KERETA", judul: "Kereta / KRL", pendek: "KRL" },
  { key: "ANGKOT", judul: "Angkot / mikrotrans", pendek: "Angkot" },
];

function kondisiRute(jumlah: number): { label: string; tone: string } {
  if (jumlah === 0) return { label: "Belum ada laporan", tone: "bg-feedback-success-soft text-status-selesai" };
  if (jumlah < 3) return { label: "Ada laporan", tone: "bg-sunbeam-soft text-sunbeam-ink" };
  return { label: "Banyak laporan", tone: "bg-feedback-danger-soft text-status-ditolak" };
}

type Filter = "SEMUA" | Kategori;

/** Interval pembaruan otomatis feed (ms). */
const REFRESH_MS = 15_000;
/** Laporan yang masuk dalam rentang ini diberi penanda "Baru masuk". */
const BARU_MASUK_MS = 15 * 60_000;

/**
 * Memuat ulang data server (feed + jumlah per moda) secara berkala selama tab
 * terlihat. State klien (filter, rute) tetap dipertahankan oleh router.refresh().
 */
function useAutoRefresh(): number | null {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const tick = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
        setNow(Date.now());
      }
    };
    const timer = window.setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router]);
  return now;
}

export function PortalLive({
  aktifPerModa,
  terbaru,
}: {
  aktifPerModa: Record<PortalModa, number>;
  terbaru: PortalLaporanItem[];
}) {
  const reduced = usePrefersReducedMotion();
  const now = useAutoRefresh();
  const [route, setRoute] = useState<RouteKey>("all");
  const [station, setStation] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("SEMUA");

  const stationInfo = STATIONS.find((item) => item.id === station)?.info;
  const routeLabel =
    route === "all" ? "3 jalur ilustrasi" : RUTE.find((item) => item.key === route)?.judul;

  function pilihStation(item: Station) {
    setStation(item.id);
    setFilter(item.kategori);
  }

  function pilihFilter(next: Filter) {
    setFilter(next);
    setStation(null);
  }

  const tampil = terbaru.filter((item) => filter === "SEMUA" || item.kategori === filter);

  return (
    <>
      <section id="pantauan-rute" className="scroll-mt-24" aria-labelledby="judul-rute">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 id="judul-rute" className="text-headline-md text-ink sm:text-headline-lg">
              Peta rute &amp; pergerakan transportasi
            </h2>
            <p className="mt-1 max-w-2xl text-body-md text-ink-muted">
              Pilih rute untuk melihat jumlah laporan aktif per moda. Klik titik halte atau
              stasiun untuk menyaring laporan warga di bawah.
            </p>
          </div>
          <div role="group" aria-label="Pilih rute" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={route === "all"}
              onClick={() => setRoute("all")}
              className={`${chipBase} ${route === "all" ? chipOn : chipOff}`}
            >
              Semua rute
            </button>
            {RUTE.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={route === item.key}
                onClick={() => setRoute(item.key)}
                className={`${chipBase} ${route === item.key ? chipOn : chipOff}`}
              >
                {item.pendek}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <Reveal className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full bg-feedback-success ${reduced ? "" : "animate-pulse-soft"}`}
                  aria-hidden="true"
                />
                <span className="text-title-md text-ink">Simulasi jalur aktif</span>
              </div>
              <span className={`${pill} bg-sunbeam-soft text-sunbeam-ink`} aria-live="polite">
                {routeLabel}
              </span>
            </div>

            <div className="overflow-hidden rounded-md border border-line bg-surface-tint p-3 sm:p-4">
              <TransitMap
                activeRoute={route}
                animate={!reduced}
                activeStation={station}
                onStation={pilihStation}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-body-md text-ink-muted" aria-live="polite">
                {stationInfo ??
                  "Peta adalah ilustrasi, bukan posisi armada sebenarnya. Klik titik untuk menyaring laporan."}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-label-sm text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-brand-700" aria-hidden="true" />
                  Bus
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full border border-line-strong bg-sunbeam" aria-hidden="true" />
                  KRL
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-feedback-success" aria-hidden="true" />
                  Angkot
                </span>
              </div>
            </div>
          </Reveal>

          <div className="flex flex-col gap-4 lg:col-span-4">
            {RUTE.map((item, index) => {
              const jumlah = aktifPerModa[item.key];
              const kondisi = kondisiRute(jumlah);
              const dimmed = route !== "all" && route !== item.key;
              const selected = route === item.key;
              return (
                <Reveal key={item.key} delayMs={index * 100} className="flex-1">
                  <button
                    type="button"
                    onClick={() => setRoute(selected ? "all" : item.key)}
                    aria-pressed={selected}
                    className={`flex h-full w-full flex-col gap-1.5 rounded-lg border p-5 text-left transition-[opacity,border-color,transform] duration-200 ease-standard active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 ${
                      selected
                        ? "border-brand-700 bg-surface-tint"
                        : "border-line bg-surface hover:border-brand-700"
                    } ${dimmed ? "opacity-50" : "opacity-100"}`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-title-md text-ink">{item.judul}</span>
                      <span className={`${pill} ${kondisi.tone}`}>{kondisi.label}</span>
                    </span>
                    <span className="text-body-md text-ink-muted">
                      <span className="tabular font-semibold text-ink">{jumlah}</span> laporan
                      aktif (baru atau diproses) dari moda ini.
                    </span>
                    <span className="pt-1 font-mono text-mono-sm text-brand-700">
                      Moda: {MODA_TAMPILAN[item.key]}
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section id="keluhan-terbaru" className="scroll-mt-24" aria-labelledby="judul-terbaru">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 id="judul-terbaru" className="text-headline-md text-ink sm:text-headline-lg">
              Laporan warga terbaru
            </h2>
            <p className="mt-1 max-w-2xl text-body-md text-ink-muted">
              Setiap keluhan yang masuk langsung tampil di sini, apa pun statusnya, dan diperbarui
              otomatis. Identitas pelapor, kode tiket, dan isi keluhan tidak ditampilkan.
            </p>
          </div>
          <div role="group" aria-label="Saring kategori" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={filter === "SEMUA"}
              onClick={() => pilihFilter("SEMUA")}
              className={`${chipBase} ${filter === "SEMUA" ? chipOn : chipOff}`}
            >
              Semua
            </button>
            {KATEGORI_LABELS.map((kategori) => (
              <button
                key={kategori}
                type="button"
                aria-pressed={filter === kategori}
                onClick={() => pilihFilter(kategori)}
                className={`${chipBase} ${filter === kategori ? chipOn : chipOff}`}
              >
                {KATEGORI_TAMPILAN[kategori]}
              </button>
            ))}
          </div>
        </div>

        {tampil.length === 0 ? (
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface p-6 text-body-md text-ink-muted">
            <Icon name="inbox" className="text-ink-subtle" />
            Belum ada laporan untuk kategori ini.
          </div>
        ) : (
          <ul key={filter} className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tampil.map((item, index) => (
              <LaporanCard key={item.key} item={item} index={index} animate={!reduced} now={now} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function LaporanCard({
  item,
  index,
  animate,
  now,
}: {
  item: PortalLaporanItem;
  index: number;
  animate: boolean;
  now: number | null;
}) {
  const baruMasuk = now !== null && now - new Date(item.createdAt).getTime() < BARU_MASUK_MS;
  const kategori = item.kategori && isKategori(item.kategori) ? item.kategori : null;
  const status = isStatus(item.status) ? item.status : null;
  const prioritas = item.prioritas && isPrioritas(item.prioritas) ? item.prioritas : null;
  const moda = item.moda && isModa(item.moda) ? MODA_TAMPILAN[item.moda] : "Moda tidak disebut";

  return (
    <li
      className={`flex flex-col justify-between gap-4 rounded-lg border bg-surface p-5 ${baruMasuk ? "border-brand-700" : "border-line"} transition-[border-color,box-shadow] duration-200 ease-standard hover:border-brand-700 hover:shadow-md sm:p-6 ${
        animate ? "animate-rise-in" : ""
      }`}
      style={animate ? { animationDelay: `${Math.min(index, 8) * 60}ms` } : undefined}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-label-sm text-ink-muted">
            <Icon name={item.moda === "KERETA" ? "train" : "bus"} size={16} />
            {moda}
            {baruMasuk ? (
              <span className={`${pill} ml-1 bg-sunbeam text-sunbeam-ink`}>Baru masuk</span>
            ) : null}
          </span>
          {status ? (
            <span className={`${pill} ${STATUS_PILL[status]}`}>{STATUS_TAMPILAN[status]}</span>
          ) : null}
        </div>
        <p className="text-body-lg text-ink">
          {kategori
            ? `Keluhan ${KATEGORI_TAMPILAN[kategori].toLowerCase()}`
            : "Keluhan baru, menunggu klasifikasi petugas"}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {kategori ? (
            <span className={`${pill} bg-surface-tint text-brand-800`}>
              {KATEGORI_TAMPILAN[kategori]}
            </span>
          ) : (
            <span className={`${pill} bg-surface-muted text-ink-muted`}>Belum diklasifikasi</span>
          )}
          {prioritas ? (
            <span
              className={`${pill} ${
                prioritas === "HIGH"
                  ? "bg-feedback-danger-soft text-status-ditolak"
                  : prioritas === "MEDIUM"
                    ? "bg-feedback-warning-soft text-priority-medium"
                    : "bg-surface-muted text-ink-muted"
              }`}
            >
              {PRIORITAS_TAMPILAN[prioritas]}
            </span>
          ) : null}
        </div>
        <time dateTime={item.createdAt} className="shrink-0 text-label-sm text-ink-muted">
          {formatDateTimeShortWib(item.createdAt)}
        </time>
      </div>
    </li>
  );
}
