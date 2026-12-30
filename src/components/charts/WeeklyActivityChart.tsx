"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeeklyActivityPoint } from "@/types/mentor";

interface WeeklyActivityChartProps {
  data: WeeklyActivityPoint[];
}

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function WeeklyActivityChart({ data }: WeeklyActivityChartProps) {
  const isClient = useIsClient();

  if (!isClient) {
    return (
      <div className="h-64 w-full animate-pulse rounded-xl bg-slate-100" />
    );
  }

  const hasActivity = data.some((d) => d.studyMinutes > 0);

  return (
    <div className="space-y-2">
      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
          >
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
              cursor={{ fill: "#f1f5f9" }}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="studyMinutes"
              name="Minutes Studied"
              fill="#4f46e5"
              radius={[8, 8, 0, 0]}
              maxBarSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {!hasActivity && (
        <p className="text-center text-xs text-slate-500">
          No study minutes recorded yet this week. Complete tasks or log a study
          session to populate this chart.
        </p>
      )}
    </div>
  );
}
