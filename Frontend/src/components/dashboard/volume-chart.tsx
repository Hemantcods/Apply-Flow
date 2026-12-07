"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ChartPoint } from "@/types";

export function VolumeChart({ data }: { data: ChartPoint[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="volume-sent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--airmail)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--airmail)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="2 4"
            stroke="var(--border)"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            dy={6}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            width={40}
          />
          <Tooltip
            cursor={{ stroke: "var(--border)" }}
            contentStyle={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: 2,
              fontSize: 12,
              color: "var(--card-foreground)",
              boxShadow: "0 12px 30px -18px rgba(24,35,29,0.45)",
            }}
            labelStyle={{ fontWeight: 600, marginBottom: 4 }}
          />
          <Area
            type="monotone"
            dataKey="sent"
            name="Emails sent"
            stroke="var(--airmail)"
            strokeWidth={2}
            fill="url(#volume-sent)"
            activeDot={{ r: 3.5 }}
          />
          <Area
            type="monotone"
            dataKey="replies"
            name="Replies"
            stroke="var(--primary)"
            strokeWidth={1.75}
            fill="transparent"
            activeDot={{ r: 3.5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
