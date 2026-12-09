"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

interface Report {
  code: string;
  category: string;
  status: string;
  priority: string;
  date: string;
  description: string;
}

const DEMO_REPORTS: Report[] = [
  {
    code: "TKT-20261206-0022",
    category: "Ketepatan Waktu",
    status: "Selesai",
    priority: "High",
    date: "06 Des, 15:14",
    description: "Bus terlambat lebih dari satu jam tanpa penjelasan.",
  },
  {
    code: "TKT-20261206-0019",
    category: "Fasilitas",
    status: "Diproses",
    priority: "High",
    date: "06 Des, 14:14",
    description: "Eskalator menuju lantai keberangkatan berhenti mendadak.",
  },
  {
    code: "TKT-20261206-0023",
    category: "Ketepatan Waktu",
    status: "Diproses",
    priority: "High",
    date: "06 Des, 14:14",
    description: "Jadwal keberangkatan kereta berubah mendadak dan pengumuman terlambat.",
  },
  {
    code: "TKT-20261205-0020",
    category: "Kenyamanan",
    status: "Diproses",
    priority: "High",
    date: "05 Des, 17:14",
    description: "Ventilasi di dalam angkot sangat buruk dan penumpang sesak.",
  },
  {
    code: "TKT-20261205-0037",
    category: "Pelayanan Petugas",
    status: "Diproses",
    priority: "High",
    date: "05 Des, 16:14",
    description: "Petugas loket menolak membantu penumpang difabel.",
  },
  {
    code: "TKT-20261205-0015",
    category: "Keamanan",
    status: "Baru",
    priority: "Medium",
    date: "05 Des, 12:40",
    description: "Penerangan di area halte kurang saat malam hari.",
  },
];

const CATEGORIES = [
  "Semua",
  "Ketepatan Waktu",
  "Fasilitas",
  "Kenyamanan",
  "Pelayanan Petugas",
  "Keamanan",
];

export function LatestReports() {
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const loadReports = useCallback(async () => {
    setLoadError(false);
    try {
      const response = await fetch("/api/public/laporan-terbaru", { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal memuat laporan terbaru.");
      const data = (await response.json()) as Report[];
      setAllReports(data);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
    window.addEventListener("lapoin:ticket-created", loadReports);
    return () => window.removeEventListener("lapoin:ticket-created", loadReports);
  }, [loadReports]);

  const visibleReports = useMemo(
    () => {
      const savedCodes = new Set(allReports.map((report) => report.code));
      const reports = [...allReports, ...DEMO_REPORTS.filter((report) => !savedCodes.has(report.code))];
      return selectedCategory === "Semua"
        ? reports
        : reports.filter((report) => report.category === selectedCategory);
    },
    [allReports, selectedCategory],
  );

  return (
    <section id="laporan-terbaru" className="border-t border-[#D1E0EE] bg-[#F4FAFF] py-9 sm:py-12">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#161C20] sm:text-[1.75rem]">
              Laporan warga terbaru
            </h2>
            <p className="mt-1 text-sm text-[#5D6B7A]">
              Transparansi laporan warga terbaru dan status penanganannya.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Filter laporan berdasarkan kategori">
            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  type="button"
                  key={category}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-8 shrink-0 rounded-full px-3 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00507D] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "bg-[#00507D] text-white"
                      : "border border-[#D1E0EE] bg-white text-[#25364A] hover:bg-[#E7F2FF]"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleReports.map((report) => (
            <article
              key={report.code}
              className="flex min-h-[112px] flex-col justify-between rounded-xl border border-[#DCE3ED] bg-white p-3.5 shadow-[0_1px_2px_rgba(37,54,74,0.04)] transition-shadow hover:shadow-[0_5px_16px_rgba(37,54,74,0.08)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] font-medium text-[#00507D]">
                    {report.code}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${
                      report.status === "Selesai"
                        ? "bg-[#DCFCE7] text-[#14532D]"
                        : report.status === "Diproses"
                          ? "bg-[#FEF3C7] text-[#78350F]"
                          : "bg-[#E7F2FF] text-[#003352]"
                    }`}
                  >
                    {report.status}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-[1.55] text-[#25364A]">
                  {report.description}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF2F6] pt-2.5">
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#E7F2FF] px-2 py-1 text-[9px] font-semibold text-[#003352]">
                    {report.category}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 text-[9px] font-semibold ${
                      report.priority === "High"
                        ? "bg-[#FEE2E2] text-[#991B1B]"
                        : "bg-[#FEF3C7] text-[#78350F]"
                    }`}
                  >
                    {report.priority}
                  </span>
                </div>
                <time className="shrink-0 text-[9px] font-medium text-[#25364A]">
                  {report.date}
                </time>
              </div>
            </article>
          ))}
          {!loading && loadError ? (
            <p role="alert" className="rounded-xl border border-[#DCE3ED] bg-white p-5 text-sm text-[#5D6B7A]">
              Laporan terbaru belum dapat dimuat. Coba muat ulang halaman.
            </p>
          ) : null}
          {!loading && visibleReports.length === 0 ? (
            <p className="rounded-xl border border-[#DCE3ED] bg-white p-5 text-sm text-[#5D6B7A]">
              Belum ada laporan warga untuk kategori ini.
            </p>
          ) : null}
          {loading
            ? Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-xl border border-[#DCE3ED] bg-white"
                  aria-hidden="true"
                />
              ))
            : null}
        </div>
      </div>
    </section>
  );
}
