"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DashboardTrenItem } from "@/lib/dashboard";

export function TrendChart({ data }: { data: DashboardTrenItem[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="dashboard-trend-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0369A1" stopOpacity={0.22} />
            <stop offset="100%" stopColor="#0369A1" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#E7F2FF" vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={{ fill: "#40474F", fontSize: 11 }}
        />
        <YAxis
          allowDecimals={false}
          width={32}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "#40474F", fontSize: 11 }}
        />
        <Tooltip />
        <Area
          type="monotone"
          dataKey="total"
          stroke="#00507D"
          fill="url(#dashboard-trend-area)"
          strokeWidth={2.5}
          activeDot={{ r: 5, fill: "#FCDF46", stroke: "#00507D", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
