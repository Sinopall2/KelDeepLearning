"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { DashboardDistribusiItem } from "@/lib/dashboard";

const CATEGORY_COLORS: Record<string, string> = {
  FASILITAS: "#075985",
  INFORMASI_LAYANAN: "#3730A3",
  KEAMANAN: "#991B1B",
  KENYAMANAN: "#065F46",
  KETEPATAN_WAKTU: "#92400E",
  PELAYANAN_PETUGAS: "#6B21A8",
};

export function CategoryDistributionChart({ data }: { data: DashboardDistribusiItem[] }) {
  const total = data.reduce((sum, item) => sum + item.total, 0);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="nama"
          cx="50%"
          cy="50%"
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={2}
          stroke="none"
        >
          {data.map((item) => (
            <Cell key={item.key} fill={CATEGORY_COLORS[item.key] ?? "#0F766E"} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
