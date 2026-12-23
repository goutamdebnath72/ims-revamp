"use client";

// components/search/results/TableView.tsx
//
// THE TABLE VIEW (the first look of the page, kept exactly as it was approved): a table when the list has room for it (56 rem of its own width, a container query, so it does not matter whether the window is wide or the window is narrow with a sidebar beside it), and cards when it has not (one set of rows, two ways to draw them). A whole row opens the incident; the incident number inside it is a real link, so the keyboard, a middle click and
// "open in a new tab" work as on any link. All sizes are rem, long text is cut with an ellipsis, so the list looks the same on every monitor.
// The table shows the seven columns that fit the box, always the whole box wide, so it never scrolls or slides. The two support-side names (lib/incident-handlers.ts) are held back: when the mouse rests on a row, a strip opens under that one row with its "Call received by" and "Last comment by" (components/search/results/useRowPeek.ts); the header and the other rows do not move. On a touch screen every row shows its strip.
import * as React from "react";
import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import type { IncidentDTO } from "@/lib/types";
import { PriorityMark, StatusBadge, PRIORITY_STYLE, priorityLevel } from "@/components/incident";
import { OnBehalfTag } from "@/components/incident/OnBehalfTag";
import { SpAdminTag } from "@/components/incident/SpAdminTag";
import { cn } from "dsp-shared/cn";
import { useLoading } from "@/context/LoadingContext";
import { incidentDepartment } from "@/lib/incident-department";
import { useOpenIncident, when, placeLabel } from "./shared";
import { useRowPeek } from "./useRowPeek";
import { PersonName } from "@/components/incident/PersonName";
import { incidentIntent } from "@/lib/incident-warm";

/** The columns of the table with their proportions (rem is only a ratio here: the table is as wide as its box and shares the width in these proportions). */
const COLS = [
  { key: "incident", label: "Incident", rem: 16 },
  { key: "requestor", label: "Requestor", rem: 12 },
  { key: "department", label: "Department", rem: 10.5 },
  { key: "location", label: "Location", rem: 9.5 },
  { key: "priority", label: "Priority", rem: 7 },
  { key: "status", label: "Status", rem: 8.5 },
  { key: "reported", label: "Reported", rem: 9.5 },
] as const;
const OPEN_REM = 3;
const TOTAL_REM = COLS.reduce((n, c) => n + c.rem, OPEN_REM);
const pct = (rem: number) => `${((rem / TOTAL_REM) * 100).toFixed(3)}%`;

export function TableView({ rows }: { rows: IncidentDTO[] }) {
  const open = useOpenIncident();
  const { setIsLoading } = useLoading();
  const list = rows.filter((r) => r && r.id);
  const peek = useRowPeek();
  return (
    <div className="@container">
      {/* room for it: the table, with a strip opening under the one row the mouse rests on */}
      <div {...peek.boxProps} className="hidden overflow-hidden rounded-2xl border border-line @4xl:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Incidents found, newest first</caption>
          <colgroup>
            {COLS.map((c) => <col key={c.key} style={{ width: pct(c.rem) }} />)}
            <col style={{ width: pct(OPEN_REM) }} />
          </colgroup>
          <thead>
            <tr className="bg-primary-500/[0.07] text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft">
              {COLS.map((c) => <th key={c.key} scope="col" className="px-4 py-3">{c.label}</th>)}
              <th scope="col" className="px-2 py-3"><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          {list.map((i, n) => {
              const at = when(i.reportedOn);
              const dept = incidentDepartment(i);
              const shown = peek.touch || peek.openId === String(i.id);
              const edge = PRIORITY_STYLE[priorityLevel(i.priority)].edge;
              return (
                <tbody key={i.id} {...peek.rowProps(String(i.id))} className="border-t border-line first:border-t-0">
                <tr onClick={() => open(i.id)} {...incidentIntent(i.id)} style={{ animationDelay: `${Math.min(n, 12) * 28}ms` }} className={cn("row-in group cursor-pointer transition-colors hover:bg-primary-500/[0.07]", shown && "bg-primary-500/[0.07]", edge)}>
                  <td className="px-4 py-3.5 align-middle">
                    <Link href={`/incidents/${i.id}`} {...incidentIntent(i.id)} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="block truncate font-mono text-sm font-bold text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">
                      #{i.id}
                    </Link>
                    <span className="block truncate text-sm font-semibold text-ink">{i.incidentType?.name || "Incident"}</span>
                    {i.jobTitle && <span className="block truncate text-xs text-ink-soft">{i.jobTitle}</span>}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <span className="block truncate text-sm font-semibold text-ink">{i.requestor?.name ? <PersonName name={i.requestor.name} designation={i.requestor.designation} /> : "—"}</span>
                    <OnBehalfTag incident={i} className="mt-1" />
                    <SpAdminTag incident={i} className="mt-1" />
                  </td>
                  <td className="px-4 py-3.5 align-middle"><span className="line-clamp-2 break-words text-sm text-ink">{dept || "—"}</span></td>
                  <td className="px-4 py-3.5 align-middle"><span className="line-clamp-2 break-words text-sm text-ink">{placeLabel(i.location) || "—"}</span></td>
                  <td className="px-4 py-3.5 align-middle"><PriorityMark priority={i.priority} /></td>
                  <td className="px-4 py-3.5 align-middle"><StatusBadge status={i.status} wrap /></td>
                  <td className="px-4 py-3.5 align-middle">
                    <span className="block text-sm font-semibold text-ink">{at.toFormat("dd MMM yyyy")}</span>
                    <span className="block text-xs text-ink-soft">{at.toFormat("h:mm a")}</span>
                  </td>
                  <td className="px-2 py-3.5 text-right align-middle">
                    <ChevronRight aria-hidden className="ml-auto size-5 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
                  </td>
                </tr>
                {/* the strip: closed it takes no room (grid row of 0), open it glides to its height; closed it is also out of reach of the keyboard and of screen readers */}
                <tr aria-hidden={!shown} className={cn("cursor-pointer", shown && "bg-primary-500/[0.07]", edge)} onClick={() => open(i.id)} {...incidentIntent(i.id)}>
                  <td colSpan={COLS.length + 1} className="p-0">
                    <div inert={!shown} className={cn("grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none", shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <div className="min-h-0 overflow-hidden">
                        <dl className="flex flex-wrap gap-x-10 gap-y-2 px-4 pb-3.5 pt-0.5">
                          <div className="min-w-0"><dt className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft">Call received by</dt><dd className="truncate text-sm font-semibold text-ink">{i.receivedBy || "—"}</dd></div>
                          <div className="min-w-0"><dt className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft">Last comment by</dt><dd className="truncate text-sm font-semibold text-ink">{i.lastCommentBy || "—"}</dd></div>
                        </dl>
                      </div>
                    </div>
                  </td>
                </tr>
                </tbody>
              );
            })}
        </table>
      </div>

      {/* not enough room: cards, two across once there is room for two */}
      <ul className="grid gap-3 @2xl:grid-cols-2 @4xl:hidden">
        {list.map((i, n) => {
          const at = when(i.reportedOn);
          return (
            <li key={i.id} className="row-in" style={{ animationDelay: `${Math.min(n, 12) * 28}ms` }}>
              <article onClick={() => open(i.id)} {...incidentIntent(i.id)} className={cn("tile press group h-full cursor-pointer rounded-2xl p-4 transition hover:border-sky-400/55 dark:hover:bg-white/[0.08]", PRIORITY_STYLE[priorityLevel(i.priority)].cardEdge)}>
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={i.status} />
                  <span className="text-xs font-medium text-ink-soft">{at.toFormat("dd MMM yyyy, h:mm a")}</span>
                </div>
                <Link href={`/incidents/${i.id}`} {...incidentIntent(i.id)} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="mt-3 block break-all font-mono text-sm font-bold text-primary-700 hover:underline dark:text-primary-300">#{i.id}</Link>
                <h3 className="text-base font-bold text-ink">{i.incidentType?.name || "Incident"}</h3>
                {i.jobTitle && <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{i.jobTitle}</p>}
                <OnBehalfTag incident={i} className="mt-2" />
                <SpAdminTag incident={i} className="mt-2" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                  <span className="min-w-0 truncate font-semibold text-ink">{i.requestor?.name ? <PersonName name={i.requestor.name} designation={i.requestor.designation} /> : "—"}</span>
                  <PriorityMark priority={i.priority} className="text-xs" />
                  {i.location && <span className="flex min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{placeLabel(i.location)}</span></span>}
                </div>
                {(incidentDepartment(i) || i.receivedBy || i.lastCommentBy) && (
                  <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-xs text-ink-soft">
                    {incidentDepartment(i) && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Department</dt><dd className="min-w-0 truncate text-ink">{incidentDepartment(i)}</dd></div>}
                    {i.receivedBy && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Call received by</dt><dd className="min-w-0 truncate text-ink"><PersonName name={i.receivedBy} designation={i.receivedByDesignation} /></dd></div>}
                    {i.lastCommentBy && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Last comment by</dt><dd className="min-w-0 truncate text-ink"><PersonName name={i.lastCommentBy} designation={i.lastCommentByDesignation} /></dd></div>}
                  </dl>
                )}
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
