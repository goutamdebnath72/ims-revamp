"use client";

// components/StatusChart.tsx
//
// "Incidents by Status" on the dashboard: one pill column for each status (New, Processed, Pending, Resolved, Closed), its count above it, the tallest one lifted. It is the shared pill chart of dsp-shared (PillColumns, the design the owner chose
// 2026-12-11); each status keeps the colour it always had (amber, sky, violet, emerald, slate), and the hover says "Status: n incidents". It fills the height of its card.

import * as React from "react";
import { BarChart3 } from "lucide-react";
import PillColumns, { type PillTone } from "dsp-shared/PillColumns";

export interface StatusDatum {
  name: string;
  count: number;
}

const STATUS_TONE: Record<string, PillTone> = {
  New: "amber",
  Processed: "sky",
  Pending: "violet",
  Resolved: "emerald",
  Closed: "slate",
};

export default function StatusChart({ data }: { data: StatusDatum[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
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
      <div className="min-h-0 flex-1 pt-1">
        <PillColumns
          fill
          label="Incidents by status"
          // grows again when the figures change (a new filter)
          resetKey={data.map((d) => `${d.name}:${d.count}`).join("|") || String(total)}
          items={data.map((d) => ({
            key: d.name,
            label: d.name,
            value: d.count,
            valueLabel: String(d.count),
            tone: STATUS_TONE[d.name] ?? "sky",
            title: `${d.name}: ${d.count} ${d.count === 1 ? "incident" : "incidents"}`,
          }))}
        />
      </div>
    </div>
  );
}
