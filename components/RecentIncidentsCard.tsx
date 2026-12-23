"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Activity, ChevronRight } from "lucide-react";
import { CardHead } from "@/components/dashboard/CardHead";
import { DateTime } from "luxon";
import { useLoading } from "@/context/LoadingContext";
import { Tooltip } from "@/components/ui";
import { PriorityMark, StatusBadge } from "@/components/incident";
import { OnBehalfTag } from "@/components/incident/OnBehalfTag";
import { SpAdminTag } from "@/components/incident/SpAdminTag";
import type { IncidentDTO } from "@/lib/types";
import { PersonName } from "@/components/incident/PersonName";
import { incidentIntent, warmIncident } from "@/lib/incident-warm";

function toLuxon(value: string | Date): DateTime {
  if (value instanceof Date) return DateTime.fromJSDate(value);
  return DateTime.fromISO(String(value));
}

export default function RecentIncidentsCard({
  incidents,
  fit,
}: {
  incidents?: IncidentDTO[];
  /** Inside a one-screen page (components/dashboard/fitPage.css): the five rows share the card's height and every size follows the card's own height, so nothing scrolls. */
  fit?: boolean;
}) {
  const router = useRouter();
  const { isLoading, setIsLoading } = useLoading();

  const recentIncidents = [...(incidents || [])]
    .sort((a, b) => {
      const dateA = toLuxon(a.reportedOn);
      const dateB = toLuxon(b.reportedOn);
      return dateB.toMillis() - dateA.toMillis();
    })
    .slice(0, 5);

  const handleItemClick = (id: string) => {
    setIsLoading(true);
    warmIncident(id);
    router.push(`/incidents/${id}`);
  };

  if (recentIncidents.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm font-medium text-ink-soft">
        No recent activity to display.
      </div>
    );
  }

  // In a one-screen page every size is a figure named in fitPage.css (it follows the card's own height); otherwise the normal fixed sizes.
  const size = {
    head: fit ? "pb-[var(--fit-row-gap)]" : "pb-3",
    list: fit ? "mt-[var(--fit-row-gap)] grid min-h-0 flex-1 grid-rows-[repeat(5,minmax(0,1fr))] gap-[var(--fit-row-gap)]" : "mt-3 space-y-2.5",
    row: fit ? "h-full overflow-hidden px-[var(--fit-row-px)]" : "px-4 py-3",
    main: fit ? "text-[length:var(--fit-text-md)]" : "text-sm",
    meta: fit ? "text-[length:var(--fit-text-sm)]" : "text-xs",
  };

  return (
    <div className="flex h-full flex-col">
      <CardHead icon={Activity} tone="cyan" title="Recent Activity" sub="Latest 5 updates" fit={fit} className={`border-b border-line ${size.head}`} />

      <ul className={size.list}>
        {recentIncidents.map((incident) => (
          <li key={incident.id} className={fit ? "min-h-0" : undefined}>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleItemClick(incident.id)}
              {...incidentIntent(incident.id)}
              className={`tile press group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl text-left transition hover:border-sky-400/55 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] disabled:opacity-50 ${size.row}`}
            >
              <div className="min-w-0 flex-1">
                <p className={`truncate font-bold text-ink ${size.main}`}>
                  {incident.incidentType?.name || "Incident"}
                </p>
                <p className={`mt-0.5 truncate text-ink/75 ${size.meta}`}>
                  <span className="font-mono font-semibold text-primary-700 dark:text-primary-300">
                    #{incident.id}
                  </span>{" "}
                  · Reported by {incident.requestor?.name ? <PersonName name={incident.requestor.name} designation={incident.requestor.designation} /> : "Unknown"}
                </p>
                <OnBehalfTag incident={incident} className="mt-1" />
                <SpAdminTag incident={incident} className="mt-1" />
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <PriorityMark
                  priority={incident.priority}
                  className={`hidden w-20 sm:inline-flex ${size.meta}`}
                />

                <span className={`hidden w-32 text-right font-medium text-ink/75 md:inline-block ${size.meta}`}>
                  {toLuxon(incident.reportedOn)
                    .setZone("Asia/Kolkata")
                    .toFormat("dd MMM, h:mm a")}
                </span>

                <Tooltip content={incident.status}>
                  <span>
                    <StatusBadge
                      status={incident.status}
                      className="min-w-[5.25rem] justify-center"
                    />
                  </span>
                </Tooltip>

                <ChevronRight className="size-4 text-ink/70 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
