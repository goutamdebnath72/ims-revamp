"use client";

import * as React from "react";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { DashboardFilterContext } from "@/context/DashboardFilterContext";
import { INCIDENT_STATUS } from "@/lib/constants";
import { isOwnerOf } from "@/lib/on-behalf";
import { Button } from "@/components/ui";
import GenericDashboard, {
  type ChartLayoutConfig,
  type StatCardConfig,
} from "./GenericDashboard";

export default function StandardUserDashboard() {
  const { data: session } = useSession();
  const { incidents } = React.useContext(DashboardFilterContext);
  const user = session?.user;

  const myIncidents = React.useMemo(() => {
    if (!user || !incidents) return [];
    return incidents.filter((i) => isOwnerOf(user, i));
  }, [user, incidents]);

  const statCards: StatCardConfig[] = [
    {
      title: "Your Open Incidents",
      value: myIncidents.filter(
        (i) =>
          i.status === INCIDENT_STATUS.NEW ||
          i.status === INCIDENT_STATUS.PROCESSED ||
          i.status === INCIDENT_STATUS.PENDING_TELECOM_ACTION ||
          i.status === INCIDENT_STATUS.PENDING_ETL
      ).length,
      color: "secondary",
      filterStatus: "open",
    },
    {
      title: "Your Resolved",
      value: myIncidents.filter((i) => i.status === INCIDENT_STATUS.RESOLVED)
        .length,
      color: "success",
      filterStatus: "Resolved",
    },
    {
      title: "Your Closed",
      value: myIncidents.filter((i) => i.status === INCIDENT_STATUS.CLOSED)
        .length,
      color: "default",
      filterStatus: "Closed",
    },
  ];

  const chartLayoutConfig: ChartLayoutConfig = {
    layout: "1_full",
    recentIncidents: myIncidents,
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-ink">
            Dashboard
          </h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            Track your open, resolved, and closed support incidents.
          </p>
        </div>

        <Link href="/raise">
          <Button variant="primary" size="md">
            <FilePlus2 className="size-4" />
            Raise New Incident
          </Button>
        </Link>
      </div>

      <GenericDashboard
        statCards={statCards}
        chartLayoutConfig={chartLayoutConfig}
      />
    </div>
  );
}
