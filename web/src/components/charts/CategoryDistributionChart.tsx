"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { DashboardDistribusiItem } from "@/lib/dashboard";

const CATEGORY_COLORS: Record<string, string> = {
  FASILITAS: "#00507D",
  INFORMASI_LAYANAN: "#B45309",
  KEAMANAN: "#BA1A1A",
  KENYAMANAN: "#15803D",
  KETEPATAN_WAKTU: "#D4AE00",
  PELAYANAN_PETUGAS: "#0369A1",
};

export function CategoryDistributionChart({ data }: { data: DashboardDistribusiItem[] }) {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
      <div
        className="relative h-32 w-32 shrink-0 sm:h-40 sm:w-40"
        role="img"
        aria-label={`Grafik donat distribusi kategori, ${total} tiket`}
      >
        <div
          className="absolute inset-[16%] rounded-full border-[10px] border-[#E7F2FF]"
          aria-hidden="true"
        />
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="nama"
              cx="50%"
              cy="50%"
              innerRadius="67%"
              outerRadius="88%"
              paddingAngle={total > 0 ? 2 : 0}
              stroke="none"
            >
              {data.map((item) => (
                <Cell
                  key={item.key}
                  fill={item.total > 0 ? CATEGORY_COLORS[item.key] ?? "#00507D" : "#E7F2FF"}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tabular-nums text-ink">{total}</span>
          <span className="text-caption text-ink-muted">Tiket</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-1 gap-1 sm:min-w-0 sm:gap-2">
        {data.map((item) => {
          const percentage = total > 0 ? Math.round((item.total / total) * 100) : 0;
          return (
            <li key={item.key} className="flex min-w-0 items-center gap-2 text-caption">
              <span
                className="h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: CATEGORY_COLORS[item.key] ?? "#00507D" }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-ink">{item.nama}</span>
              <span className="shrink-0 tabular-nums text-ink-muted">{item.total} ({percentage}%)</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
