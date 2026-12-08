"use client";

// components/dashboard/RoleDashboard.tsx
// ONE SCREEN FOR THE FOUR TEAM DASHBOARDS (Telecom, ETL, Network AMC, Biometric AMC): the header with the filters, then the cards and charts. What differs between the teams is only data (lib/role-dashboards.ts); this component draws whichever description it is given.
import * as React from "react";
import { DashboardFilterContext } from "@/context/DashboardFilterContext";
import { ROLE_DASHBOARDS, buildRoleDashboard, incidentsFor, type RoleDashboardKey } from "@/lib/role-dashboards";
import GenericDashboard, { type ChartLayoutConfig } from "@/components/GenericDashboard";
import { DashboardHeader } from "./DashboardHeader";

export default function RoleDashboard({ team }: { team: RoleDashboardKey }) {
  const spec = ROLE_DASHBOARDS[team];
  const { filters, setFilters, resetFilters, incidents } = React.useContext(DashboardFilterContext);
  const scoped = React.useMemo(() => incidentsFor(spec, incidents), [spec, incidents]);
  const { cards, bars, ring } = React.useMemo(() => buildRoleDashboard(spec, scoped), [spec, scoped]);
  const charts: ChartLayoutConfig = { layout: "2_over_1", barChartData: bars, pieChartData: ring, recentIncidents: scoped };
  return (
    <div className="space-y-6">
      <DashboardHeader title={spec.title} scope={spec.scope} filters={filters} setFilters={setFilters} resetFilters={resetFilters} />
      <GenericDashboard statCards={cards} chartLayoutConfig={charts} />
    </div>
  );
}
