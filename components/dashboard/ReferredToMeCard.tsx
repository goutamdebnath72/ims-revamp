"use client";

// components/dashboard/ReferredToMeCard.tsx
// THE SP ADMIN'S "REFERRED TO YOU" CARD, on the General tab of the dashboard (lib/sp-admin-referral.ts). The General tab holds every general incident, so a referral would be one row among many; this card lists only the open ones an admin has handed over, whatever date or shift the dashboard is on, and is not drawn at all when there are none.
// It asks the server on its own (the dashboard's date and shift filters do not apply: a referral from yesterday is still waiting), every 15 seconds.
import * as React from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, Forward } from "lucide-react";
import { DateTime } from "luxon";
import { PriorityMark, StatusBadge } from "@/components/incident";
import { jsonFetcher } from "@/lib/fetcher";
import { INCIDENT_STATUS, TEAMS } from "@/lib/constants";
import type { IncidentListResponse } from "@/lib/types";
import { PersonName } from "@/components/incident/PersonName";
import { incidentIntent } from "@/lib/incident-warm";

const KEY = `/api/incidents?${new URLSearchParams({ category: "general", assignedTeam: TEAMS.SP_ADMIN, status: INCIDENT_STATUS.PROCESSED, limit: "20" })}`;

export default function ReferredToMeCard() {
  const { data } = useSWR<IncidentListResponse>(KEY, jsonFetcher, { refreshInterval: 15000, revalidateOnFocus: true });
  const rows = data?.incidents ?? [];
  if (rows.length === 0) return null;
  return (
    <section aria-label="Referred to you" className="rounded-3xl border border-amber-500/45 bg-amber-500/10 p-4 shadow-[0_0.75rem_2rem_-1rem_rgb(245_158_11/0.55)] dark:border-amber-400/40 dark:bg-amber-400/10 sm:p-5">
      <header className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-500/20 text-amber-800 ring-1 ring-amber-500/40 dark:text-amber-200">
          <Forward className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading text-base font-bold leading-tight text-ink">Referred to you by admins</h3>
          <p className="text-xs font-medium text-ink-soft">These general incidents are waiting for you. Open one to read the admin&apos;s reason.</p>
        </div>
        <span className="shrink-0 rounded-full border border-amber-500/50 bg-amber-500/25 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-100">{data?.totalIncidents ?? rows.length}</span>
      </header>
      <ul className="mt-3 space-y-2">
        {rows.map((i) => (
          <li key={i.id}>
            <Link href={`/incidents/${i.id}`} {...incidentIntent(i.id)} className="tile press group flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 transition hover:border-amber-500/55 dark:bg-white/[0.04]">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{i.incidentType?.name || "Incident"}</p>
                <p className="truncate text-xs text-ink/75">
                  <span className="font-mono font-semibold text-primary-700 dark:text-primary-300">#{i.id}</span> · Reported by {i.requestor?.name ? <PersonName name={i.requestor.name} designation={i.requestor.designation} /> : "Unknown"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <PriorityMark priority={i.priority} className="hidden w-20 text-xs sm:inline-flex" />
                <span className="hidden text-xs font-medium text-ink/75 md:inline-block">{DateTime.fromISO(String(i.reportedOn)).setZone("Asia/Kolkata").toFormat("dd MMM, h:mm a")}</span>
                <StatusBadge status={i.status} className="min-w-[5.25rem] justify-center" />
                <ChevronRight className="size-4 text-ink/70 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
