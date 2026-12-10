"use client";

import * as React from "react";
import { CalendarDays, ChevronDown, RotateCcw } from "lucide-react";
import { DateTime } from "luxon";
import type { DashboardFilters } from "@/context/DashboardFilterContext";
import { cn } from "dsp-shared/cn";
import {
  Badge,
  DatePicker,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
} from "@/components/ui";

export function formatDashboardDateRange(
  currentDateRange: DashboardFilters["dateRange"]
): string {
  const { start, end } = currentDateRange;
  if (!start || !end) return "All Time";
  const now = DateTime.local().setZone("Asia/Kolkata");
  if (start.hasSame(now, "day") && end.hasSame(now, "day")) return "Today";
  if (
    start.hasSame(now.startOf("week"), "day") &&
    end.hasSame(now.endOf("day"), "day")
  ) {
    return "This Week";
  }
  if (
    start.hasSame(now.startOf("month"), "day") &&
    end.hasSame(now.endOf("day"), "day")
  ) {
    return "This Month";
  }
  if (start.toISODate() === end.toISODate()) {
    return start.toFormat("d MMM, yy");
  }
  return `${start.toFormat("d MMM")} - ${end.toFormat("d MMM, yy")}`;
}

export interface DashboardFilterBarProps {
  filters: DashboardFilters;
  setFilters: React.Dispatch<React.SetStateAction<DashboardFilters>>;
  resetFilters: () => void;
}

const presetOptions: Array<{
  id: "today" | "week" | "month" | "all";
  label: string;
}> = [
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "all", label: "All Time" },
];

const shiftOptions = ["All", "A", "B", "C"] as const;

export default function DashboardFilterBar({
  filters,
  setFilters,
  resetFilters,
}: DashboardFilterBarProps) {
  const [open, setOpen] = React.useState(false);
  const { dateRange, shift } = filters;

  const setPresetRange = (rangeName: "today" | "week" | "month" | "all") => {
    const now = DateTime.local().setZone("Asia/Kolkata");
    let newDateRange: DashboardFilters["dateRange"] = {
      start: null,
      end: null,
    };
    if (rangeName === "today") {
      newDateRange = { start: now.startOf("day"), end: now.endOf("day") };
    } else if (rangeName === "week") {
      newDateRange = { start: now.startOf("week"), end: now.endOf("day") };
    } else if (rangeName === "month") {
      newDateRange = { start: now.startOf("month"), end: now.endOf("day") };
    }
    setFilters((prev) => ({ ...prev, dateRange: newDateRange }));
    setOpen(false);
  };

  const activeLabel = formatDashboardDateRange(dateRange);
  const hasActiveFilter =
    Boolean(dateRange.start || dateRange.end) || shift !== "All";

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <Tooltip content="Reset Filters">
        <button
          type="button"
          onClick={resetFilters}
          aria-label="Reset Filters"
          className={cn(
            "press group grid size-10.5 cursor-pointer place-items-center rounded-2xl border backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5",
            "border-cyan-500/30 bg-gradient-to-br from-cyan-50/90 via-white/90 to-white/95 text-cyan-700 shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_0.35rem_1rem_-0.4rem_rgb(6_182_212/0.25)] hover:border-cyan-500/65",
            "dark:border-cyan-400/35 dark:bg-gradient-to-br dark:from-cyan-950/75 dark:via-[#0d2236]/92 dark:to-[#071522]/95 dark:text-cyan-300 dark:shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_0.5rem_1.25rem_-0.4rem_rgb(0_0_0/0.6)] dark:hover:border-cyan-300/75 dark:hover:text-cyan-200"
          )}
        >
          <RotateCcw className="size-4 transition-transform duration-200 group-hover:-rotate-45" />
        </button>
      </Tooltip>

      {shift !== "All" && (
        <Badge
          tone="secondary"
          className="px-3 py-1.5 text-[0.75rem] font-bold"
        >
          Shift: {shift}
        </Badge>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            id="date-range-button"
            type="button"
            className={cn(
              "press group inline-flex h-10.5 cursor-pointer items-center gap-2.5 rounded-2xl border pl-2 pr-3.5 text-[0.875rem] font-bold tracking-[0.01em] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5",
              "border-sky-500/35 bg-gradient-to-r from-sky-50/95 via-white/92 to-cyan-50/90 text-ink shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_0.45rem_1.25rem_-0.45rem_rgb(14_165_233/0.28)] hover:border-sky-500/65",
              "dark:border-sky-400/40 dark:bg-gradient-to-r dark:from-sky-950/80 dark:via-[#0d243a]/92 dark:to-cyan-950/75 dark:text-ink dark:shadow-[0_1px_0_rgb(255_255_255/0.16)_inset,0_0.55rem_1.4rem_-0.4rem_rgb(14_165_233/0.35)] dark:hover:border-sky-300/75",
              hasActiveFilter &&
                "border-primary-500/55 dark:border-sky-300/60"
            )}
          >
            <span className="grid size-6.5 shrink-0 place-items-center rounded-xl bg-sky-500/18 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300 dark:ring-sky-400/45">
              <CalendarDays className="size-3.5" />
            </span>
            <span>{activeLabel}</span>
            <ChevronDown className="size-4 text-sky-600/80 transition-transform duration-200 group-data-[state=open]:rotate-180 dark:text-sky-300/85" />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          className="w-[20.5rem] space-y-4 rounded-[1.5rem] border border-sky-500/25 bg-gradient-to-br from-sky-50/95 via-white/95 to-white/98 p-4 backdrop-blur-xl shadow-[0_1px_0_rgb(255_255_255/0.9)_inset,0_1.35rem_3rem_-0.75rem_rgb(3_105_161/0.25)] dark:border-sky-400/30 dark:bg-gradient-to-br dark:from-sky-950/90 dark:via-[#0b1f33]/95 dark:to-[#071420]/98 dark:shadow-[0_1px_0_rgb(255_255_255/0.14)_inset,0_1.5rem_3.25rem_-0.75rem_rgb(0_0_0/0.85)]"
        >
          <div className="space-y-1">
            {presetOptions.map((preset) => {
              const selected = activeLabel === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetRange(preset.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-[0.875rem] font-semibold transition",
                    selected
                      ? "bg-primary-500/15 text-primary-700 ring-1 ring-primary-500/30 dark:bg-sky-400/18 dark:text-sky-200 dark:ring-sky-400/35"
                      : "text-ink/90 hover:bg-primary-500/10 hover:text-ink"
                  )}
                >
                  <span>{preset.label}</span>
                  {selected && (
                    <span className="size-2 rounded-full bg-primary-500 shadow-[0_0_0.5rem_rgb(14_165_233/0.8)] dark:bg-sky-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="h-px bg-sky-500/15 dark:bg-sky-400/20" />

          <div className="space-y-3">
            <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-soft">
              Custom Range
            </p>
            <DatePicker
              compact
              label="Start Date"
              value={dateRange.start || null}
              onChange={(newValue) =>
                setFilters((prev) => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, start: newValue },
                }))
              }
            />
            <DatePicker
              compact
              label="End Date"
              value={dateRange.end || null}
              onChange={(newValue) =>
                setFilters((prev) => ({
                  ...prev,
                  dateRange: { ...prev.dateRange, end: newValue },
                }))
              }
            />
          </div>

          <div className="h-px bg-sky-500/15 dark:bg-sky-400/20" />

          <div>
            <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-soft">
              Filter by Shift
            </p>
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-sky-500/20 bg-white/70 p-1 dark:border-sky-400/20 dark:bg-white/[0.04]">
              {shiftOptions.map((opt) => {
                const active = shift === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, shift: opt }))
                    }
                    className={cn(
                      "cursor-pointer rounded-lg py-1.5 text-[0.75rem] font-bold transition",
                      active
                        ? "bg-gradient-to-r from-primary-500 to-primary-700 text-white shadow-sm"
                        : "text-ink-soft hover:text-ink"
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
