"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export interface StatusDatum {
  name: string;
  count: number;
}

const BAR_GRADIENT_MAP: Record<string, string> = {
  New: "url(#statusGrad-amber)",
  Processed: "url(#statusGrad-sky)",
  Pending: "url(#statusGrad-violet)",
  Resolved: "url(#statusGrad-emerald)",
  Closed: "url(#statusGrad-slate)",
};

export default function StatusChart({ data }: { data: StatusDatum[] }) {
  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <header className="mb-3 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/45">
          <BarChart3 className="size-5" />
        </span>
        <div>
          <h3 className="font-heading text-[1.125rem] font-bold leading-tight tracking-tight text-ink sm:text-[1.25rem]">
            Incidents by Status
          </h3>
          <p className="text-[0.75rem] font-semibold text-ink/80">
            Distribution in current filter
          </p>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 16, left: -8, bottom: 4 }}
          >
            <defs>
              <linearGradient id="statusGrad-amber" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="statusGrad-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
              <linearGradient id="statusGrad-violet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
              <linearGradient id="statusGrad-emerald" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="statusGrad-slate" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#64748b" />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--ess-line)"
              strokeOpacity={0.7}
              vertical={false}
            />
            <XAxis
              dataKey="name"
              tick={{
                fill: "var(--ess-ink)",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
              axisLine={{ stroke: "var(--ess-line)" }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, "dataMax + 1"]}
              tick={{
                fill: "var(--ess-ink)",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
              axisLine={{ stroke: "var(--ess-line)" }}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgb(56 189 248 / 0.1)" }}
              contentStyle={{
                backgroundColor: "var(--ess-card-solid)",
                borderColor: "var(--ess-line)",
                borderRadius: "0.875rem",
                color: "var(--ess-ink)",
                fontSize: "0.8125rem",
                fontWeight: 600,
                boxShadow: "0 0.75rem 2rem -0.5rem rgba(0,0,0,0.45)",
              }}
              itemStyle={{ color: "var(--ess-ink)" }}
              labelStyle={{ color: "var(--ess-ink)" }}
            />
            <Legend
              wrapperStyle={{ paddingTop: "0.375rem" }}
              formatter={(value) => (
                <span className="text-[0.8125rem] font-semibold text-ink/90">
                  {value}
                </span>
              )}
            />
            <Bar
              dataKey="count"
              name="Total Incidents"
              fill="#38bdf8"
              radius={[10, 10, 0, 0]}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={BAR_GRADIENT_MAP[entry.name] || "url(#statusGrad-sky)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
