"use client";

import { useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  StageAnalyticsPoint,
  WeeklyActivityPoint,
} from "@/types/mentor";

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function StudyTrendChart({ data }: { data: WeeklyActivityPoint[] }) {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="h-72 w-full animate-pulse rounded-xl bg-slate-100" />
    );
  }

  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="indigoFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e2e8f0"
          />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#64748b", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#64748b", fontSize: 12 }}
            unit="m"
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="studyMinutes"
            name="Study Minutes"
            stroke="#4f46e5"
            strokeWidth={2.5}
            fill="url(#indigoFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StageProgressChart({
  data,
}: {
  data: StageAnalyticsPoint[];
}) {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="h-72 w-full animate-pulse rounded-xl bg-slate-100" />
    );
  }

  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 20, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="#e2e8f0"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#64748b", fontSize: 12 }}
            unit="%"
          />
          <YAxis
            type="category"
            dataKey="stage"
            tickLine={false}
            axisLine={false}
            width={110}
            tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
          />
          <Tooltip
            cursor={{ fill: "#f1f5f9" }}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="completedPct"
            name="Stage Completion %"
            fill="#4f46e5"
            radius={[0, 6, 6, 0]}
            barSize={14}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
