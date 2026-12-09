"use client";

import type { DashboardDistribusiItem } from "@/lib/dashboard";

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: "#BA1A1A",
  MEDIUM: "#D4AE00",
  LOW: "#00507D",
};

export function PriorityChart({ data }: { data: DashboardDistribusiItem[] }) {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="flex h-full flex-col justify-center gap-6 py-2">
      {data.map((item) => {
        const percentage = total > 0 ? Math.round((item.total / total) * 100) : 0;
        return (
          <div key={item.key} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-ink">{item.nama}</span>
              <span className="shrink-0 font-mono text-caption tabular-nums text-ink-muted">
                {item.total} tiket ({percentage}%)
              </span>
            </div>
            <div
              className="h-3.5 overflow-hidden rounded-full bg-[#E7F2FF]"
              role="progressbar"
              aria-label={`Prioritas ${item.nama}`}
              aria-valuenow={percentage}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${percentage}%`,
                  backgroundColor: PRIORITY_COLORS[item.key] ?? "#00507D",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
