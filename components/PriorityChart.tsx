"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PieChart as PieChartIcon } from "lucide-react";
import { DateTime } from "luxon";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS: Record<string, string> = {
  High: "url(#priorityGrad-high)",
  Medium: "url(#priorityGrad-medium)",
  Low: "url(#priorityGrad-low)",
};

const LABEL_CLASSES: Record<string, string> = {
  High: "fill-rose-600 dark:fill-rose-300",
  Medium: "fill-amber-700 dark:fill-amber-300",
  Low: "fill-sky-700 dark:fill-sky-300",
};

export interface PriorityDatum {
  name: string;
  value: number;
}

export interface PriorityChartProps {
  data: PriorityDatum[];
  view?: string;
  dateRange: { start: DateTime | null; end: DateTime | null };
  userRole?: string;
  shift?: string;
  incidentTypeFilter?: string;
}

export default function PriorityChart({
  data,
  view,
  dateRange,
  userRole,
  shift,
  incidentTypeFilter,
}: PriorityChartProps) {
  const router = useRouter();
  const hasData = data.some((item) => item.value > 0);

  const handlePieClick = (entryData: { name?: string }) => {
    if (entryData && entryData.name) {
      const category = userRole === "sys_admin" ? view || "general" : "general";
      const params = new URLSearchParams();
      params.append("priority", entryData.name);
      params.append("category", category);
      params.append("status", "open");
      if (incidentTypeFilter) {
        params.append("incidentType", incidentTypeFilter);
      }
      if (shift && shift !== "All") {
        params.append("shift", shift);
      }
      if (dateRange.start) {
        const iso = dateRange.start.toISO();
        if (iso) params.append("startDate", iso);
      }
      if (dateRange.end) {
        const iso = dateRange.end.toISO();
        if (iso) params.append("endDate", iso);
      }
      router.push(`/search?${params.toString()}`);
    }
  };

  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <header className="mb-3 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-500/15 text-violet-700 ring-1 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/45">
          <PieChartIcon className="size-5" />
        </span>
        <div>
          <h3 className="font-heading text-[1.125rem] font-bold leading-tight tracking-tight text-ink sm:text-[1.25rem]">
            Open Incidents by Priority
          </h3>
          <p className="text-[0.75rem] font-semibold text-ink/80">
            Click a slice to drill down
          </p>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <defs>
                <linearGradient id="priorityGrad-high" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fb7185" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
                <linearGradient id="priorityGrad-medium" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
                <linearGradient id="priorityGrad-low" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
              </defs>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius="68%"
                fill="#38bdf8"
                dataKey="value"
                nameKey="name"
                label={({ x, y, textAnchor, name, value }) => (
                  <text
                    x={x}
                    y={y}
                    textAnchor={textAnchor}
                    dominantBaseline="central"
                    className={`text-[0.8125rem] font-bold ${
                      LABEL_CLASSES[String(name)] || "fill-ink"
                    }`}
                  >
                    {`${name}: ${value}`}
                  </text>
                )}
                onClick={handlePieClick}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    aria-label={`${entry.name} priority: ${entry.value} open incidents`}
                    fill={COLORS[entry.name] || "url(#priorityGrad-low)"}
                    stroke="rgb(255 255 255 / 0.2)"
                    strokeWidth={1.5}
                    style={{ cursor: "pointer" }}
                    onMouseDown={(e) => e.preventDefault()}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--ess-card-solid)",
                  borderColor: "var(--ess-line)",
                  borderRadius: "0.875rem",
                  color: "var(--ess-ink)",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  boxShadow: "0 0.75rem 2rem -0.5rem rgba(0,0,0,0.45)",
                }}
              />
              <Legend
                wrapperStyle={{ paddingTop: "0.375rem" }}
                formatter={(value) => (
                  <span className="text-[0.8125rem] font-semibold text-ink/90">
                    {value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-sm font-medium text-ink-soft">
            No open incidents to display.
          </div>
        )}
      </div>
    </div>
  );
}
