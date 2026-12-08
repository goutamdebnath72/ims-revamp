"use client";

// components/dashboard/DashboardHeader.tsx
// THE TOP OF A DASHBOARD: the title and, under it, one line saying whose incidents these are; the filter bar (period, shift, reset: it shows what is on) at the right. Wraps under the title on a narrow screen. The Admin dashboard has its own, older top; the four team dashboards (RoleDashboard) share this one.
import * as React from "react";
import type { DashboardFilters } from "@/context/DashboardFilterContext";
import DashboardFilterBar from "@/components/DashboardFilterBar";

export function DashboardHeader({ title, scope, filters, setFilters, resetFilters }: {
  title: string;
  scope: string;
  filters: DashboardFilters;
  setFilters: React.Dispatch<React.SetStateAction<DashboardFilters>>;
  resetFilters: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-ink">{title}</h2>
        <p className="mt-1 text-sm font-medium text-ink-soft">{scope}</p>
      </div>
      <DashboardFilterBar filters={filters} setFilters={setFilters} resetFilters={resetFilters} />
    </div>
  );
}
