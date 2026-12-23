"use client";

// components/search/results/TimelineView.tsx
//
// THE TIMELINE VIEW: the same rows told as a story. Incidents are gathered under their day ("Today", "Yesterday", "Thursday"), a thin rail runs down the page with a coloured node for each incident (the colour is its priority), and every entry is a card that says what happened, to whom, where and how it stands. The time sits left of the rail when there is room for it (a container query, 42 rem of the list's own width) and inside the card when there is not.
// A whole card opens the incident; the incident number inside it is a real link (keyboard, middle click, "open in a new tab"). All sizes are rem, long text is cut or clamped, so it looks the same on every monitor.
import * as React from "react";
import Link from "next/link";
import { ChevronRight, MapPin, User } from "lucide-react";
import type { IncidentDTO } from "@/lib/types";
import { PriorityMark, StatusBadge, PRIORITY_STYLE, priorityLevel } from "@/components/incident";
import { OnBehalfTag } from "@/components/incident/OnBehalfTag";
import { SpAdminTag } from "@/components/incident/SpAdminTag";
import { cn } from "dsp-shared/cn";
import { useLoading } from "@/context/LoadingContext";
import { groupByDay } from "@/lib/results-view";
import { incidentDepartment } from "@/lib/incident-department";
import { useOpenIncident, when, placeLabel } from "./shared";
import { PersonName } from "@/components/incident/PersonName";
import { incidentIntent } from "@/lib/incident-warm";

export function TimelineView({ rows }: { rows: IncidentDTO[] }) {
  const open = useOpenIncident();
  const { setIsLoading } = useLoading();
  const groups = React.useMemo(() => groupByDay(rows.filter((r) => r && r.id)), [rows]);
  let n = 0;
  return (
    <div className="@container space-y-8">
      {groups.map((g) => (
        <section key={g.key} aria-label={`${g.label}, ${g.date}`}>
          <header className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h3 className="font-heading text-base font-bold tracking-tight text-ink">{g.label}</h3>
            {g.date && g.label !== g.date && <span className="text-sm font-medium text-ink-soft">{g.date}</span>}
            <span className="ml-auto rounded-full border border-line bg-card-solid/50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-ink-soft">{g.items.length}</span>
          </header>
          <ol className="mt-3">
            {g.items.map((i) => {
              const at = when(i.reportedOn);
              const style = PRIORITY_STYLE[priorityLevel(i.priority)];
              const delay = Math.min(n++, 12) * 28;
              return (
                <li key={i.id} className="row-in grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 @2xl:grid-cols-[4.5rem_1.25rem_minmax(0,1fr)]" style={{ animationDelay: `${delay}ms` }}>
                  <time dateTime={at.toISO() ?? undefined} className="hidden pt-[1.3rem] text-right text-xs font-bold tabular-nums text-ink-soft @2xl:block">{at.toFormat("h:mm a")}</time>
                  {/* the rail: a thin line through every node, which ends at the last one */}
                  <div aria-hidden className="relative flex justify-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2 before:bg-ink/15 [li:last-child_&]:before:bottom-auto [li:last-child_&]:before:h-6">
                    <span className={cn("relative z-10 mt-[1.35rem] size-3 rounded-full", style.dot)} />
                  </div>
                  <div className="pb-3">
                    <article onClick={() => open(i.id)} {...incidentIntent(i.id)} className="tile press group cursor-pointer rounded-2xl p-4 transition hover:border-sky-400/55 dark:hover:bg-white/[0.08]">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                        <div className="min-w-0">
                          <Link href={`/incidents/${i.id}`} {...incidentIntent(i.id)} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="block break-all font-mono text-xs font-bold text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">#{i.id}</Link>
                          <h4 className="mt-0.5 text-base font-bold leading-snug text-ink">{i.incidentType?.name || "Incident"}</h4>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge status={i.status} />
                          <ChevronRight aria-hidden className="size-4 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
                        </div>
                      </div>
                      {i.jobTitle && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{i.jobTitle}</p>}
                      <OnBehalfTag incident={i} className="mt-2" />
                      <SpAdminTag incident={i} className="mt-2" />
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                        <PriorityMark priority={i.priority} className="text-xs" />
                        <span className="flex min-w-0 items-center gap-1.5"><User className="size-3.5 shrink-0" aria-hidden /><span className="truncate font-semibold text-ink">{i.requestor?.name ? <PersonName name={i.requestor.name} designation={i.requestor.designation} /> : "—"}</span>{incidentDepartment(i) && <span className="hidden truncate @xl:inline">· {incidentDepartment(i)}</span>}</span>
                        {i.location && <span className="flex min-w-0 items-center gap-1.5"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{placeLabel(i.location)}</span></span>}
                        <span className="font-medium tabular-nums @2xl:hidden">{at.toFormat("h:mm a")}</span>
                      </div>
                    </article>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
