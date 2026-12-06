// components/GenericDashboard.tsx
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import CountUp from "react-countup";
import {
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  FolderOpen,
  Network,
  Sparkles,
} from "lucide-react";
import { DashboardFilterContext } from "@/context/DashboardFilterContext";
import type { IncidentDTO } from "@/lib/types";
import { cn } from "@/lib/cn";
import StatusChart, { type StatusDatum } from "./StatusChart";
import PriorityChart, { type PriorityDatum } from "./PriorityChart";
import RecentIncidentsCard from "./RecentIncidentsCard";
import TeamAvailabilityCard from "./TeamAvailabilityCard";

export interface StatCardConfig {
  title: string;
  value: number;
  color?: string;
  filterStatus: string;
}

export interface ChartLayoutConfig {
  layout: "2x2" | "2_over_1" | "1_full";
  barChartData?: StatusDatum[];
  pieChartData?: PriorityDatum[];
  recentIncidents?: IncidentDTO[];
}

export interface GenericDashboardProps {
  statCards?: StatCardConfig[];
  chartLayoutConfig?: ChartLayoutConfig;
  currentView?: string;
  userRole?: string;
  incidentTypeFilter?: string;
  totalCount?: number;
}

interface CardVisualTheme {
  surface: string;
  border: string;
  topBeam: string;
  glow: string;
  iconBox: string;
  valueText: string;
  bar: string;
  arrow: string;
}

const cardThemes: Record<string, CardVisualTheme> = {
  warning: {
    surface:
      "bg-gradient-to-br from-amber-50/90 via-white/85 to-white/95 dark:from-amber-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-amber-500/25 hover:border-amber-500/60 dark:border-amber-400/25 dark:hover:border-amber-400/65",
    topBeam: "via-amber-400/75",
    glow: "bg-amber-400",
    iconBox:
      "bg-amber-500/15 text-amber-700 ring-amber-500/35 dark:bg-amber-400/20 dark:text-amber-300 dark:ring-amber-400/40",
    valueText: "text-amber-700 dark:text-amber-300",
    bar: "bg-gradient-to-r from-amber-500 to-amber-400 shadow-[0_0_12px_rgb(245_158_11/0.45)]",
    arrow: "text-amber-600 dark:text-amber-300",
  },
  info: {
    surface:
      "bg-gradient-to-br from-sky-50/90 via-white/85 to-white/95 dark:from-sky-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-sky-500/25 hover:border-sky-500/60 dark:border-sky-400/25 dark:hover:border-sky-400/65",
    topBeam: "via-sky-400/80",
    glow: "bg-sky-400",
    iconBox:
      "bg-sky-500/15 text-sky-700 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/40",
    valueText: "text-sky-700 dark:text-sky-300",
    bar: "bg-gradient-to-r from-sky-500 to-cyan-400 shadow-[0_0_12px_rgb(14_165_233/0.5)]",
    arrow: "text-sky-600 dark:text-sky-300",
  },
  secondary: {
    surface:
      "bg-gradient-to-br from-violet-50/90 via-white/85 to-white/95 dark:from-violet-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-violet-500/25 hover:border-violet-500/60 dark:border-violet-400/25 dark:hover:border-violet-400/65",
    topBeam: "via-violet-400/80",
    glow: "bg-violet-400",
    iconBox:
      "bg-violet-500/15 text-violet-700 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/40",
    valueText: "text-violet-700 dark:text-violet-300",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-400 shadow-[0_0_12px_rgb(139_92_246/0.5)]",
    arrow: "text-violet-600 dark:text-violet-300",
  },
  cyan: {
    surface:
      "bg-gradient-to-br from-cyan-50/90 via-white/85 to-white/95 dark:from-cyan-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-cyan-500/25 hover:border-cyan-500/60 dark:border-cyan-400/25 dark:hover:border-cyan-400/65",
    topBeam: "via-cyan-400/80",
    glow: "bg-cyan-400",
    iconBox:
      "bg-cyan-500/15 text-cyan-700 ring-cyan-500/35 dark:bg-cyan-400/20 dark:text-cyan-300 dark:ring-cyan-400/40",
    valueText: "text-cyan-700 dark:text-cyan-300",
    bar: "bg-gradient-to-r from-cyan-500 to-teal-400 shadow-[0_0_12px_rgb(6_182_212/0.5)]",
    arrow: "text-cyan-600 dark:text-cyan-300",
  },
  rose: {
    surface:
      "bg-gradient-to-br from-rose-50/90 via-white/85 to-white/95 dark:from-rose-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-rose-500/25 hover:border-rose-500/60 dark:border-rose-400/25 dark:hover:border-rose-400/65",
    topBeam: "via-rose-400/80",
    glow: "bg-rose-400",
    iconBox:
      "bg-rose-500/15 text-rose-700 ring-rose-500/35 dark:bg-rose-400/20 dark:text-rose-300 dark:ring-rose-400/40",
    valueText: "text-rose-700 dark:text-rose-300",
    bar: "bg-gradient-to-r from-rose-500 to-pink-400 shadow-[0_0_12px_rgb(244_63_94/0.5)]",
    arrow: "text-rose-600 dark:text-rose-300",
  },
  primary: {
    surface:
      "bg-gradient-to-br from-primary-50/90 via-white/85 to-white/95 dark:from-primary-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-primary-500/25 hover:border-primary-500/60 dark:border-primary-400/25 dark:hover:border-primary-400/65",
    topBeam: "via-primary-400/80",
    glow: "bg-primary-400",
    iconBox:
      "bg-primary-500/15 text-primary-700 ring-primary-500/35 dark:bg-primary-400/20 dark:text-primary-300 dark:ring-primary-400/40",
    valueText: "text-primary-700 dark:text-primary-300",
    bar: "bg-gradient-to-r from-primary-500 to-sky-400 shadow-[0_0_12px_rgb(14_165_233/0.5)]",
    arrow: "text-primary-600 dark:text-primary-300",
  },
  success: {
    surface:
      "bg-gradient-to-br from-emerald-50/90 via-white/85 to-white/95 dark:from-emerald-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-emerald-500/25 hover:border-emerald-500/60 dark:border-emerald-400/25 dark:hover:border-emerald-400/65",
    topBeam: "via-emerald-400/80",
    glow: "bg-emerald-400",
    iconBox:
      "bg-emerald-500/15 text-emerald-700 ring-emerald-500/35 dark:bg-emerald-400/20 dark:text-emerald-300 dark:ring-emerald-400/40",
    valueText: "text-emerald-700 dark:text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgb(16_185_129/0.5)]",
    arrow: "text-emerald-600 dark:text-emerald-300",
  },
  default: {
    surface:
      "bg-gradient-to-br from-slate-100/90 via-white/85 to-white/95 dark:from-slate-800/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
    border:
      "border-slate-400/30 hover:border-slate-400/65 dark:border-slate-400/25 dark:hover:border-slate-300/55",
    topBeam: "via-slate-300/60",
    glow: "bg-slate-400",
    iconBox:
      "bg-slate-500/15 text-slate-700 ring-slate-400/35 dark:bg-slate-400/20 dark:text-slate-200 dark:ring-slate-400/40",
    valueText: "text-slate-700 dark:text-slate-200",
    bar: "bg-gradient-to-r from-slate-400 to-slate-300",
    arrow: "text-slate-500 dark:text-slate-300",
  },
};

function getCardIcon(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes("new")) return Sparkles;
  if (lower.includes("processed") || lower.includes("assigned")) return Clock;
  if (lower.includes("open")) return FolderOpen;
  if (lower.includes("telecom")) return Network;
  if (lower.includes("etl")) return Cpu;
  if (lower.includes("resolved")) return CheckCircle2;
  if (lower.includes("closed")) return Archive;
  return Clock;
}

function StatCard({
  title,
  value,
  color,
  totalCount,
  onClick,
}: {
  title: string;
  value: number;
  color: string;
  totalCount: number;
  onClick: () => void;
}) {
  const theme = cardThemes[color] || cardThemes.primary;
  const Icon = getCardIcon(title);
  const share =
    totalCount > 0 ? Math.min(100, Math.round((value / totalCount) * 100)) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "press group relative flex min-h-[8.5rem] w-full cursor-pointer flex-col justify-between gap-2 overflow-hidden rounded-[1.5rem] border p-3.5 text-left backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 sm:px-4 sm:py-3.5",
        "shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.22)]",
        "dark:shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1.35rem_3rem_-1rem_rgb(0_0_0/0.75)]",
        theme.surface,
        theme.border
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent to-transparent",
          theme.topBeam
        )}
      />

      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-25 blur-2xl transition-opacity duration-300 group-hover:opacity-45 dark:opacity-35 dark:group-hover:opacity-55",
          theme.glow
        )}
      />

      <div className="relative flex items-start justify-between gap-2">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-xl ring-1",
            theme.iconBox
          )}
        >
          <Icon className="size-4" />
        </span>
        <ArrowUpRight
          className={cn(
            "size-4 shrink-0 opacity-80 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100",
            theme.arrow
          )}
        />
      </div>

      <div className="relative space-y-1">
        <h3 className="min-h-[2.1rem] font-heading text-[1rem] font-bold leading-tight text-ink">
          {title}
        </h3>
        <p
          className={cn(
            "font-heading font-extrabold leading-none tracking-tight",
            value.toString().length > 4 ? "text-3xl" : "text-4xl",
            theme.valueText
          )}
        >
          <CountUp end={value} duration={1.5} separator="," />
        </p>
      </div>

      <div className="relative space-y-1.5">
        <div className="flex items-center justify-between text-[0.75rem] font-semibold leading-tight text-ink/85 tabular-nums">
          {totalCount > 0 ? (
            <span>
              <strong className="font-bold text-ink">{share}%</strong> of total
            </span>
          ) : (
            <span>No incidents</span>
          )}
        </div>
        <div
          aria-hidden
          className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10"
        >
          <span
            className={cn(
              "block h-full rounded-full transition-all duration-500",
              theme.bar
            )}
            style={{
              width: `${value > 0 ? Math.max(8, share) : 0}%`,
            }}
          />
        </div>
      </div>
    </button>
  );
}

export default function GenericDashboard({
  statCards = [],
  chartLayoutConfig,
  currentView,
  userRole,
  incidentTypeFilter,
  totalCount,
}: GenericDashboardProps) {
  const router = useRouter();
  const { filters } = React.useContext(DashboardFilterContext);

  const effectiveTotal =
    totalCount ?? chartLayoutConfig?.recentIncidents?.length ?? 0;

  const constructCardUrl = (status: string) => {
    const params = new URLSearchParams();
    params.append("status", status);

    if (currentView) {
      params.append("category", currentView);
    }

    if (filters.shift && filters.shift !== "All") {
      params.append("shift", filters.shift);
    }
    if (filters.dateRange?.start) {
      const iso = filters.dateRange.start.toISO();
      if (iso) params.append("startDate", iso);
    }
    if (filters.dateRange?.end) {
      const iso = filters.dateRange.end.toISO();
      if (iso) params.append("endDate", iso);
    }

    return `/search?${params.toString()}`;
  };

  const renderChartContent = (
    chartName: "Bar Chart" | "Pie Chart" | "RA card" | "TA card"
  ) => {
    switch (chartName) {
      case "Bar Chart":
        return <StatusChart data={chartLayoutConfig?.barChartData || []} />;
      case "Pie Chart":
        return (
          <PriorityChart
            data={chartLayoutConfig?.pieChartData || []}
            dateRange={filters.dateRange}
            view={currentView}
            shift={filters.shift}
            userRole={userRole}
            incidentTypeFilter={incidentTypeFilter}
          />
        );
      case "RA card":
        return (
          <RecentIncidentsCard incidents={chartLayoutConfig?.recentIncidents} />
        );
      case "TA card":
        return <TeamAvailabilityCard />;
      default:
        return null;
    }
  };

  const chartCardVisuals: Record<
    "Bar Chart" | "Pie Chart" | "RA card" | "TA card",
    { surface: string; beam: string; glow: string }
  > = {
    "Bar Chart": {
      surface:
        "border-sky-500/25 bg-gradient-to-br from-sky-50/90 via-white/90 to-white/95 dark:border-sky-400/25 dark:from-sky-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
      beam: "via-sky-400/80",
      glow: "bg-sky-400",
    },
    "Pie Chart": {
      surface:
        "border-violet-500/25 bg-gradient-to-br from-violet-50/90 via-white/90 to-white/95 dark:border-violet-400/25 dark:from-violet-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
      beam: "via-violet-400/80",
      glow: "bg-violet-400",
    },
    "RA card": {
      surface:
        "border-cyan-500/25 bg-gradient-to-br from-cyan-50/90 via-white/90 to-white/95 dark:border-cyan-400/25 dark:from-cyan-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
      beam: "via-cyan-400/80",
      glow: "bg-cyan-400",
    },
    "TA card": {
      surface:
        "border-amber-500/25 bg-gradient-to-br from-amber-50/90 via-white/90 to-white/95 dark:border-amber-400/25 dark:from-amber-950/50 dark:via-[#0d2236]/55 dark:to-[#071522]/60",
      beam: "via-amber-400/80",
      glow: "bg-amber-400",
    },
  };

  const renderChartCard = (
    chartName: "Bar Chart" | "Pie Chart" | "RA card" | "TA card"
  ) => {
    const content = renderChartContent(chartName);
    const visuals = chartCardVisuals[chartName];
    const panelSurface = cn(
      "relative h-[21.5rem] overflow-hidden rounded-[2rem] border backdrop-blur-xl transition-colors duration-200",
      "shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.22)]",
      "dark:shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1.35rem_3rem_-1rem_rgb(0_0_0/0.75)]",
      visuals.surface
    );

    if (chartName === "RA card" || chartName === "TA card") {
      return (
        <div className={cn(panelSurface, "flex flex-col p-5 sm:p-6")}>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent to-transparent",
              visuals.beam
            )}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-25 blur-3xl dark:opacity-35",
              visuals.glow
            )}
          />
          <div className="thin-scroll relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
            {content}
          </div>
        </div>
      );
    }
    return (
      <div className={panelSurface}>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent to-transparent",
            visuals.beam
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-25 blur-3xl dark:opacity-35",
            visuals.glow
          )}
        />
        <div className="relative h-full">{content}</div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {statCards && statCards.length > 0 && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none">
          {statCards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              color={card.color || "primary"}
              totalCount={effectiveTotal}
              onClick={() => router.push(constructCardUrl(card.filterStatus))}
            />
          ))}
        </div>
      )}

      {chartLayoutConfig?.layout === "2x2" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="space-y-5">
            {renderChartCard("Bar Chart")}
            {renderChartCard("RA card")}
          </div>
          <div className="space-y-5">
            {renderChartCard("Pie Chart")}
            {renderChartCard("TA card")}
          </div>
        </div>
      )}

      {chartLayoutConfig?.layout === "2_over_1" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>{renderChartCard("Bar Chart")}</div>
          <div>{renderChartCard("Pie Chart")}</div>
          <div className="lg:col-span-2">{renderChartCard("RA card")}</div>
        </div>
      )}

      {chartLayoutConfig?.layout === "1_full" && (
        <div>{renderChartCard("RA card")}</div>
      )}
    </div>
  );
}
