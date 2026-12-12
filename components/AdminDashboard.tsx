// components/AdminDashboard.tsx
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { DashboardFilterContext } from "@/context/DashboardFilterContext";
import { INCIDENT_STATUS } from "@/lib/constants";
import ViewToggle from "@/components/ViewToggle";
import DashboardFilterBar from "@/components/DashboardFilterBar";
import ReferredToMeCard from "@/components/dashboard/ReferredToMeCard";
import GenericDashboard, {
  type StatCardConfig,
  type ChartLayoutConfig,
} from "@/components/GenericDashboard";

export default function AdminDashboard() {
  const { data: session } = useSession();
  const user = session?.user;
  const { filters, setFilters, resetFilters, incidents } = React.useContext(
    DashboardFilterContext
  );
  const { category, incidentTypeFilter } = filters;

  const incidentsToDisplay = incidents || [];
  const newIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.NEW
  ).length;
  const processedIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.PROCESSED
  ).length;
  const pendingTelecomIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.PENDING_TELECOM_ACTION
  ).length;
  const pendingEtlIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.PENDING_ETL
  ).length;
  const resolvedIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.RESOLVED
  ).length;
  const closedIncidents = incidentsToDisplay.filter(
    (i) => i.status === INCIDENT_STATUS.CLOSED
  ).length;
  const allOpenIncidents =
    newIncidents +
    processedIncidents +
    pendingTelecomIncidents +
    pendingEtlIncidents;

  const generalViewStatCards: StatCardConfig[] = [
    {
      title: "New Incidents",
      value: newIncidents,
      color: "warning",
      filterStatus: INCIDENT_STATUS.NEW,
    },
    {
      title: "Processed",
      value: processedIncidents,
      color: "info",
      filterStatus: INCIDENT_STATUS.PROCESSED,
    },
    {
      title: "All Open",
      value: allOpenIncidents,
      color: "secondary",
      filterStatus: "open",
    },
    {
      title: "Pending Telecom",
      value: pendingTelecomIncidents,
      color: "cyan",
      filterStatus: INCIDENT_STATUS.PENDING_TELECOM_ACTION,
    },
    {
      title: "Pending ETL",
      value: pendingEtlIncidents,
      color: "rose",
      filterStatus: INCIDENT_STATUS.PENDING_ETL,
    },
    {
      title: "Resolved",
      value: resolvedIncidents,
      color: "success",
      filterStatus: INCIDENT_STATUS.RESOLVED,
    },
    {
      title: "Closed",
      value: closedIncidents,
      color: "default",
      filterStatus: INCIDENT_STATUS.CLOSED,
    },
  ];

  const systemViewStatCards: StatCardConfig[] = [
    {
      title: "New Incidents",
      value: newIncidents,
      color: "warning",
      filterStatus: INCIDENT_STATUS.NEW,
    },
    {
      title: "Processed",
      value: processedIncidents,
      color: "info",
      filterStatus: INCIDENT_STATUS.PROCESSED,
    },
    {
      title: "All Open",
      value: allOpenIncidents,
      color: "secondary",
      filterStatus: "open",
    },
    {
      title: "Resolved",
      value: resolvedIncidents,
      color: "success",
      filterStatus: INCIDENT_STATUS.RESOLVED,
    },
    {
      title: "Closed",
      value: closedIncidents,
      color: "default",
      filterStatus: INCIDENT_STATUS.CLOSED,
    },
  ];

  const systemViewChartConfig: ChartLayoutConfig = {
    layout: "2_over_1",
    barChartData: [
      { name: "New", count: newIncidents },
      { name: "Processed", count: processedIncidents },
      { name: "Pending", count: pendingTelecomIncidents + pendingEtlIncidents },
      { name: "Resolved", count: resolvedIncidents },
      { name: "Closed", count: closedIncidents },
    ],
    pieChartData: [
      {
        name: "High",
        value: incidentsToDisplay.filter(
          (i) =>
            i.priority === "High" &&
            i.status !== INCIDENT_STATUS.CLOSED &&
            i.status !== INCIDENT_STATUS.RESOLVED
        ).length,
      },
      {
        name: "Medium",
        value: incidentsToDisplay.filter(
          (i) =>
            i.priority === "Medium" &&
            i.status !== INCIDENT_STATUS.CLOSED &&
            i.status !== INCIDENT_STATUS.RESOLVED
        ).length,
      },
      {
        name: "Low",
        value: incidentsToDisplay.filter(
          (i) =>
            i.priority === "Low" &&
            i.status !== INCIDENT_STATUS.CLOSED &&
            i.status !== INCIDENT_STATUS.RESOLVED
        ).length,
      },
    ].filter((item) => item.value > 0),
    recentIncidents: incidentsToDisplay,
  };

  const generalViewChartConfig: ChartLayoutConfig = {
    layout: "2x2",
    barChartData: systemViewChartConfig.barChartData,
    pieChartData: systemViewChartConfig.pieChartData,
    recentIncidents: incidentsToDisplay,
  };

  const showGeneralView =
    user?.role === "admin" ||
    (user?.role === "sys_admin" && category === "general");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-heading text-3xl font-bold tracking-tight text-ink">
            Dashboard
          </h2>
        </div>

        {user?.role === "sys_admin" && (
          <div className="flex justify-center">
            <ViewToggle
              selectedView={category ?? "general"}
              onChange={(newCategory) => {
                if (newCategory) {
                  setFilters((prev) => ({ ...prev, category: newCategory }));
                }
              }}
            />
          </div>
        )}

        <DashboardFilterBar
          filters={filters}
          setFilters={setFilters}
          resetFilters={resetFilters}
        />
      </div>

      {/* the incidents an admin has handed to the SP Admin: on the General tab, where they belong, above the rest; nothing is drawn when there are none */}
      {user?.role === "sys_admin" && category === "general" && <ReferredToMeCard />}

      {showGeneralView ? (
        <GenericDashboard
          statCards={generalViewStatCards}
          chartLayoutConfig={generalViewChartConfig}
          currentView={category}
          userRole={user?.role}
          incidentTypeFilter={incidentTypeFilter}
          totalCount={incidentsToDisplay.length}
        />
      ) : (
        <GenericDashboard
          statCards={systemViewStatCards}
          chartLayoutConfig={systemViewChartConfig}
          currentView={category}
          userRole={user?.role}
          incidentTypeFilter={incidentTypeFilter}
          totalCount={incidentsToDisplay.length}
        />
      )}
    </div>
  );
}
