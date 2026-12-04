"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Activity, ChevronRight } from "lucide-react";
import { DateTime } from "luxon";
import { useLoading } from "@/context/LoadingContext";
import { Badge, type BadgeTone, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { IncidentDTO } from "@/lib/types";

function toLuxon(value: string | Date): DateTime {
  if (value instanceof Date) return DateTime.fromJSDate(value);
  return DateTime.fromISO(String(value));
}

function getStatusTone(status: string): BadgeTone {
  if (status === "New") return "info";
  if (status === "Processed") return "primary";
  if (status === "Resolved") return "success";
  if (status === "Closed") return "neutral";
  return "warning";
}

function getPriorityStyle(priority: string): string {
  if (priority === "High") return "text-red-600 dark:text-red-400";
  if (priority === "Medium") return "text-amber-600 dark:text-amber-300";
  return "text-sky-600 dark:text-sky-300";
}

export default function RecentIncidentsCard({
  incidents,
}: {
  incidents?: IncidentDTO[];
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
    router.push(`/incidents/${id}`);
  };

  if (recentIncidents.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm font-medium text-ink-soft">
        No recent activity to display.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line pb-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-cyan-500/15 text-cyan-700 ring-1 ring-cyan-500/35 dark:bg-cyan-400/20 dark:text-cyan-300 dark:ring-cyan-400/45">
          <Activity className="size-5" />
        </span>
        <div>
          <h3 className="font-heading text-[1.125rem] font-bold leading-tight tracking-tight text-ink sm:text-[1.25rem]">
            Recent Activity
          </h3>
          <p className="text-[0.75rem] font-semibold text-ink/80">
            Latest 5 updates
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-2.5">
        {recentIncidents.map((incident) => (
          <li key={incident.id}>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleItemClick(incident.id)}
              className="tile press group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:border-sky-400/55 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] disabled:opacity-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">
                  {incident.incidentType?.name || "Incident"}
                </p>
                <p className="mt-0.5 truncate text-xs text-ink/75">
                  <span className="font-mono font-semibold text-primary-700 dark:text-primary-300">
                    #{incident.id}
                  </span>{" "}
                  · Reported by {incident.requestor?.name || "Unknown"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span
                  className={cn(
                    "hidden w-16 text-right text-xs font-bold sm:inline-block",
                    getPriorityStyle(incident.priority)
                  )}
                >
                  {incident.priority}
                </span>

                <span className="hidden w-32 text-right text-xs font-medium text-ink/75 md:inline-block">
                  {toLuxon(incident.reportedOn)
                    .setZone("Asia/Kolkata")
                    .toFormat("dd MMM, h:mm a")}
                </span>

                <Tooltip content={incident.status}>
                  <span>
                    <Badge
                      tone={getStatusTone(incident.status)}
                      className="min-w-[5.25rem] justify-center"
                    >
                      {incident.status}
                    </Badge>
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
