"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DashboardDistribusiItem } from "@/lib/dashboard";

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: "#B91C1C",
  MEDIUM: "#92400E",
  LOW: "#334155",
};

export function PriorityChart({ data }: { data: DashboardDistribusiItem[] }) {
  const chartData = [...data].sort((a, b) => b.total - a.total);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" allowDecimals={false} hide />
        <YAxis type="category" dataKey="nama" width={90} tickLine={false} axisLine={false} />
        <Tooltip />
        <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={18}>
          {chartData.map((item) => (
            <Cell key={item.key} fill={PRIORITY_COLORS[item.key] ?? "#0F766E"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
