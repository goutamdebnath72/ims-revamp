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
import { cn } from "dsp-shared/cn";
import { DARK_BEAM, DARK_CARD, DARK_CARD_HOVER, DARK_GLOW } from "@/components/ui/surface";
import StatusChart, { type StatusDatum } from "./StatusChart";
import PriorityChart, { type PriorityDatum } from "./PriorityChart";
import RecentIncidentsCard from "./RecentIncidentsCard";
import TeamAvailabilityCard from "./TeamAvailabilityCard";
import { statCardShape, type StatCardShape } from "@/lib/stat-card-shape";
import { GOLDEN_RATIO } from "@/lib/constants";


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
  /** One-screen page (components/dashboard/fitPage.css): the cards and the Recent Activity card share the window's height, so nothing scrolls. The parent is the `.fit-page` grid; this component then adds its two rows straight into it. */
  fit?: boolean;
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
  ring: string;
  watermark: string;
}

const cardThemes: Record<string, CardVisualTheme> = {
  warning: {
    surface:
      "bg-gradient-to-br from-amber-200/80 via-amber-50/90 to-white dark:from-amber-500/30 dark:via-amber-500/10 dark:to-transparent",
    border:
      "border-amber-500/25 hover:border-amber-500/60",
    topBeam: "via-amber-400/75",
    glow: "bg-amber-400 dark:bg-amber-500",
    iconBox:
      "bg-gradient-to-br from-amber-500 to-amber-400 text-white ring-white/50 shadow-lg shadow-amber-500/40 dark:ring-white/20",
    valueText: "text-amber-700 dark:text-amber-300",
    bar: "bg-gradient-to-r from-amber-500 to-amber-400 shadow-[0_0_12px_rgb(245_158_11/0.45)]",
    arrow: "text-amber-600 dark:text-amber-300",
    ring: "stroke-amber-500 dark:stroke-amber-300",
    watermark: "text-amber-500/15 dark:text-amber-300/10",
  },
  info: {
    surface:
      "bg-gradient-to-br from-sky-200/80 via-sky-50/90 to-white dark:from-sky-500/30 dark:via-sky-500/10 dark:to-transparent",
    border:
      "border-sky-500/25 hover:border-sky-500/60",
    topBeam: "via-sky-400/80",
    glow: "bg-sky-400 dark:bg-sky-500",
    iconBox:
      "bg-gradient-to-br from-sky-500 to-sky-400 text-white ring-white/50 shadow-lg shadow-sky-500/40 dark:ring-white/20",
    valueText: "text-sky-700 dark:text-sky-300",
    bar: "bg-gradient-to-r from-sky-500 to-cyan-400 shadow-[0_0_12px_rgb(14_165_233/0.5)]",
    arrow: "text-sky-600 dark:text-sky-300",
    ring: "stroke-sky-500 dark:stroke-sky-300",
    watermark: "text-sky-500/15 dark:text-sky-300/10",
  },
  secondary: {
    surface:
      "bg-gradient-to-br from-violet-200/80 via-violet-50/90 to-white dark:from-violet-500/30 dark:via-violet-500/10 dark:to-transparent",
    border:
      "border-violet-500/25 hover:border-violet-500/60",
    topBeam: "via-violet-400/80",
    glow: "bg-violet-400 dark:bg-violet-500",
    iconBox:
      "bg-gradient-to-br from-violet-500 to-violet-400 text-white ring-white/50 shadow-lg shadow-violet-500/40 dark:ring-white/20",
    valueText: "text-violet-700 dark:text-violet-300",
    bar: "bg-gradient-to-r from-violet-500 to-fuchsia-400 shadow-[0_0_12px_rgb(139_92_246/0.5)]",
    arrow: "text-violet-600 dark:text-violet-300",
    ring: "stroke-violet-500 dark:stroke-violet-300",
    watermark: "text-violet-500/15 dark:text-violet-300/10",
  },
  cyan: {
    surface:
      "bg-gradient-to-br from-cyan-200/80 via-cyan-50/90 to-white dark:from-cyan-500/30 dark:via-cyan-500/10 dark:to-transparent",
    border:
      "border-cyan-500/25 hover:border-cyan-500/60",
    topBeam: "via-cyan-400/80",
    glow: "bg-cyan-400 dark:bg-cyan-500",
    iconBox:
      "bg-gradient-to-br from-cyan-500 to-cyan-400 text-white ring-white/50 shadow-lg shadow-cyan-500/40 dark:ring-white/20",
    valueText: "text-cyan-700 dark:text-cyan-300",
    bar: "bg-gradient-to-r from-cyan-500 to-teal-400 shadow-[0_0_12px_rgb(6_182_212/0.5)]",
    arrow: "text-cyan-600 dark:text-cyan-300",
    ring: "stroke-cyan-500 dark:stroke-cyan-300",
    watermark: "text-cyan-500/15 dark:text-cyan-300/10",
  },
  rose: {
    surface:
      "bg-gradient-to-br from-rose-200/80 via-rose-50/90 to-white dark:from-rose-500/30 dark:via-rose-500/10 dark:to-transparent",
    border:
      "border-rose-500/25 hover:border-rose-500/60",
    topBeam: "via-rose-400/80",
    glow: "bg-rose-400 dark:bg-rose-500",
    iconBox:
      "bg-gradient-to-br from-rose-500 to-rose-400 text-white ring-white/50 shadow-lg shadow-rose-500/40 dark:ring-white/20",
    valueText: "text-rose-700 dark:text-rose-300",
    bar: "bg-gradient-to-r from-rose-500 to-pink-400 shadow-[0_0_12px_rgb(244_63_94/0.5)]",
    arrow: "text-rose-600 dark:text-rose-300",
    ring: "stroke-rose-500 dark:stroke-rose-300",
    watermark: "text-rose-500/15 dark:text-rose-300/10",
  },
  primary: {
    surface:
      "bg-gradient-to-br from-primary-200/80 via-primary-50/90 to-white dark:from-primary-500/30 dark:via-primary-500/10 dark:to-transparent",
    border:
      "border-primary-500/25 hover:border-primary-500/60",
    topBeam: "via-primary-400/80",
    glow: "bg-primary-400 dark:bg-primary-500",
    iconBox:
      "bg-gradient-to-br from-primary-500 to-primary-400 text-white ring-white/50 shadow-lg shadow-primary-500/40 dark:ring-white/20",
    valueText: "text-primary-700 dark:text-primary-300",
    bar: "bg-gradient-to-r from-primary-500 to-sky-400 shadow-[0_0_12px_rgb(14_165_233/0.5)]",
    arrow: "text-primary-600 dark:text-primary-300",
    ring: "stroke-primary-500 dark:stroke-primary-300",
    watermark: "text-primary-500/15 dark:text-primary-300/10",
  },
  success: {
    surface:
      "bg-gradient-to-br from-emerald-200/80 via-emerald-50/90 to-white dark:from-emerald-500/30 dark:via-emerald-500/10 dark:to-transparent",
    border:
      "border-emerald-500/25 hover:border-emerald-500/60",
    topBeam: "via-emerald-400/80",
    glow: "bg-emerald-400 dark:bg-emerald-500",
    iconBox:
      "bg-gradient-to-br from-emerald-500 to-emerald-400 text-white ring-white/50 shadow-lg shadow-emerald-500/40 dark:ring-white/20",
    valueText: "text-emerald-700 dark:text-emerald-300",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgb(16_185_129/0.5)]",
    arrow: "text-emerald-600 dark:text-emerald-300",
    ring: "stroke-emerald-500 dark:stroke-emerald-300",
    watermark: "text-emerald-500/15 dark:text-emerald-300/10",
  },
  default: {
    surface:
      "bg-gradient-to-br from-slate-200/80 via-slate-50/90 to-white dark:from-slate-500/30 dark:via-slate-500/10 dark:to-transparent",
    border:
      "border-slate-400/30 hover:border-slate-400/65",
    topBeam: "via-slate-300/60",
    glow: "bg-slate-400 dark:bg-slate-500",
    iconBox:
      "bg-gradient-to-br from-slate-600 to-slate-400 text-white ring-white/50 shadow-lg shadow-slate-500/40 dark:ring-white/20",
    valueText: "text-slate-700 dark:text-slate-200",
    bar: "bg-gradient-to-r from-slate-400 to-slate-300",
    arrow: "text-slate-500 dark:text-slate-300",
    ring: "stroke-slate-500 dark:stroke-slate-300",
    watermark: "text-slate-500/15 dark:text-slate-300/10",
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
  fit,
  shape,
}: {
  title: string;
  value: number;
  color: string;
  totalCount: number;
  onClick: () => void;
  fit?: boolean;
  /** I make the cards square from 5 up and wide below (lib/stat-card-shape.ts); a one-screen page (fit) shapes its own */
  shape: StatCardShape;
}) {
  const theme = cardThemes[color] || cardThemes.primary;
  const Icon = getCardIcon(title);
  const share =
    totalCount > 0 ? Math.min(100, Math.round((value / totalCount) * 100)) : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ "--golden-ratio": GOLDEN_RATIO } as React.CSSProperties}
      className={cn(
        "press group @container relative block cursor-pointer overflow-hidden rounded-[1.5rem] border text-left backdrop-blur-xl transition-all duration-200 hover:-translate-y-1",
        "shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.22)]",
        fit
          ? "fit-stat-card"
          : shape === "square"
            ? "aspect-square w-full self-start [--card-u:1cqw]"
            : // wide: I give it the golden ratio (GOLDEN_RATIO in lib/constants.ts, handed to the card as --golden-ratio below) from a small screen up. I size the content by the card's height, which is its width divided by that ratio. On a phone the two-column grid keeps squares.
              "w-full self-start max-sm:aspect-square max-sm:[--card-u:1cqw] sm:aspect-(--golden-ratio) sm:[--card-u:calc(1cqw/var(--golden-ratio))]",
        DARK_CARD,
        DARK_CARD_HOVER,
        theme.surface,
        theme.border
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent to-transparent",
          DARK_BEAM,
          theme.topBeam
        )}
      />

      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-25 blur-2xl transition-opacity duration-300 group-hover:opacity-45",
          DARK_GLOW,
          theme.glow
        )}
      />

      <Icon
        aria-hidden
        className={cn(
          "pointer-events-none absolute -bottom-[calc(var(--card-u)*7)] -right-[calc(var(--card-u)*7)] size-[calc(var(--card-u)*56)] -rotate-12 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110",
          theme.watermark
        )}
        strokeWidth={1.5}
      />

      {/* Everything inside is sized in --card-u, one hundredth of the card's own width (a square card, as on the Admin dashboards) or, on a one-screen page (fitPage.css) where the card may be wider than tall, of its smaller side; so the content fits a narrow card and a wide card alike. */}
      <div className="absolute inset-0 flex flex-col justify-between p-[calc(var(--card-u)*7)]">
        <div className="flex items-start justify-between">
          <span
            className={cn("grid size-[calc(var(--card-u)*20)] shrink-0 place-items-center rounded-[calc(var(--card-u)*5.5)] ring-1", theme.iconBox)}
          >
            <Icon className="size-[55%]" />
          </span>
          <ArrowUpRight
            className={cn(
              "size-[calc(var(--card-u)*9)] shrink-0 opacity-80 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100",
              theme.arrow
            )}
          />
        </div>

        <div className="flex items-center justify-between gap-[calc(var(--card-u)*2)]">
          <p
            className={cn("font-heading font-extrabold leading-none tracking-tight drop-shadow-sm", theme.valueText)}
            style={{ fontSize: value.toString().length > 4 ? "calc(var(--card-u) * 24)" : "calc(var(--card-u) * 32)" }}
          >
            <CountUp end={value} duration={1.5} separator="," />
          </p>
          <span className="relative grid size-[calc(var(--card-u)*27)] shrink-0 place-items-center" title={`${share}% of total`}>
            <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden>
              <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.4" className="stroke-slate-900/10 dark:stroke-white/15" />
              {value > 0 && (
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${Math.max(4, share)} 100`}
                  className={cn("transition-all duration-700", theme.ring)}
                />
              )}
            </svg>
            <span className="relative font-extrabold leading-none tabular-nums text-ink" style={{ fontSize: "clamp(0.6rem, calc(var(--card-u) * 6.2), 0.95rem)" }}>
              {share}%
            </span>
          </span>
        </div>

        <div>
          <h3 className="font-heading font-bold leading-tight text-ink" style={{ fontSize: "clamp(0.8rem, calc(var(--card-u) * 9.2), 1.25rem)" }}>
            {title}
          </h3>
        </div>
      </div>

      <span aria-hidden className="absolute inset-x-0 bottom-0 h-[calc(var(--card-u)*2.2)] bg-slate-900/10 dark:bg-white/10">
        <span
          className={cn("block h-full rounded-r-full transition-all duration-700", theme.bar)}
          style={{ width: `${value > 0 ? Math.max(6, share) : 0}%` }}
        />
      </span>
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
  fit,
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
          <RecentIncidentsCard incidents={chartLayoutConfig?.recentIncidents} fit={fit} />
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
        "border-sky-500/25 bg-gradient-to-br from-sky-50/90 via-white/90 to-white/95",
      beam: "via-sky-400/80",
      glow: "bg-sky-400 dark:bg-sky-500",
    },
    "Pie Chart": {
      surface:
        "border-violet-500/25 bg-gradient-to-br from-violet-50/90 via-white/90 to-white/95",
      beam: "via-violet-400/80",
      glow: "bg-violet-400 dark:bg-violet-500",
    },
    "RA card": {
      surface:
        "border-cyan-500/25 bg-gradient-to-br from-cyan-50/90 via-white/90 to-white/95",
      beam: "via-cyan-400/80",
      glow: "bg-cyan-400 dark:bg-cyan-500",
    },
    "TA card": {
      surface:
        "border-amber-500/25 bg-gradient-to-br from-amber-50/90 via-white/90 to-white/95",
      beam: "via-amber-400/80",
      glow: "bg-amber-400 dark:bg-amber-500",
    },
  };

  const renderChartCard = (
    chartName: "Bar Chart" | "Pie Chart" | "RA card" | "TA card"
  ) => {
    const content = renderChartContent(chartName);
    const visuals = chartCardVisuals[chartName];
    const panelSurface = cn(
      "relative overflow-hidden rounded-[2rem] border backdrop-blur-xl transition-colors duration-200",
      fit ? "fit-panel" : "h-[clamp(22rem,46dvh,40rem)]",
      "shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.22)]",
      DARK_CARD,
      visuals.surface
    );

    if (fit && chartName === "RA card") {
      return (
        <div className={panelSurface}>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-8 -top-px z-10 h-px bg-gradient-to-r from-transparent to-transparent",
              DARK_BEAM,
              visuals.beam
            )}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-25 blur-3xl",
              DARK_GLOW,
              visuals.glow
            )}
          />
          <div className="fit-stage">
            <div className="h-full p-[var(--fit-card-pad)]">{content}</div>
          </div>
        </div>
      );
    }

    if (chartName === "RA card" || chartName === "TA card") {
      return (
        <div className={cn(panelSurface, "flex flex-col p-5 sm:p-6")}>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent to-transparent",
              DARK_BEAM,
              visuals.beam
            )}
          />
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-25 blur-3xl",
              DARK_GLOW,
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
            DARK_BEAM,
            visuals.beam
          )}
        />
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -right-12 -top-12 size-44 rounded-full opacity-25 blur-3xl",
            DARK_GLOW,
            visuals.glow
          )}
        />
        <div className="relative h-full">{content}</div>
      </div>
    );
  };

  return (
    <div className={fit ? "contents" : "space-y-6"}>
      {statCards && statCards.length > 0 && (
        <div
          className={
            fit
              ? "fit-stat-row"
              : "grid grid-cols-2 gap-3.5 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none"
          }
          style={fit ? ({ "--fit-count": statCards.length } as React.CSSProperties) : undefined}
        >
          {statCards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              color={card.color || "primary"}
              totalCount={effectiveTotal}
              onClick={() => router.push(constructCardUrl(card.filterStatus))}
              fit={fit}
              shape={statCardShape(statCards.length)}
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
        <div className={fit ? "min-h-0" : undefined}>{renderChartCard("RA card")}</div>
      )}
    </div>
  );
}
