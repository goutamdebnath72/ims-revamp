"use client";

// components/search/results/TableView.tsx
//
// THE TABLE VIEW (the first look of the page, kept exactly as it was approved): a table when the list has room for it (56 rem of its own width, a container query, so it does not matter whether the window is wide or the window is narrow with a sidebar beside it), and cards when it has not (one set of rows, two ways to draw them). A whole row opens the incident; the incident number inside it is a real link, so the keyboard, a middle click and
// "open in a new tab" work as on any link. All sizes are rem, long text is cut with an ellipsis, so the list looks the same on every monitor.
// The table has nine columns, wider than most windows: it is drawn at its own width (98 rem, or the whole box when that is wider) and, when the mouse rests on a row, slides left to show its right end (components/search/results/useDwellSlide.ts). The columns after Reported are the two support-side names (lib/incident-handlers.ts).
import * as React from "react";
import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import type { IncidentDTO } from "@/lib/types";
import { PriorityMark, StatusBadge, PRIORITY_STYLE, priorityLevel } from "@/components/incident";
import { OnBehalfTag } from "@/components/incident/OnBehalfTag";
import { cn } from "dsp-shared/cn";
import { useLoading } from "@/context/LoadingContext";
import { incidentDepartment } from "@/lib/incident-department";
import { useOpenIncident, when, placeLabel } from "./shared";
import { useDwellSlide } from "./useDwellSlide";

/** The columns of the table with their widths in rem (they add up to 98, the table's own width; a wider box stretches them in the same proportions). */
const COLS = [
  { key: "incident", label: "Incident", rem: 17 },
  { key: "requestor", label: "Requestor", rem: 12.5 },
  { key: "department", label: "Department", rem: 11 },
  { key: "location", label: "Location", rem: 10 },
  { key: "priority", label: "Priority", rem: 7 },
  { key: "status", label: "Status", rem: 8.5 },
  { key: "reported", label: "Reported", rem: 8 },
  { key: "received", label: "Call received by", rem: 10.5 },
  { key: "last", label: "Last comment by", rem: 10.5 },
] as const;
const OPEN_REM = 3;

export function TableView({ rows }: { rows: IncidentDTO[] }) {
  const open = useOpenIncident();
  const { setIsLoading } = useLoading();
  const list = rows.filter((r) => r && r.id);
  const slide = useDwellSlide();
  return (
    <div className="@container">
      {/* room for it: the table, slid sideways by the mouse resting on a row (on a touch screen the box scrolls instead) */}
      <div ref={slide.boxRef} {...slide.boxProps} className="hidden overflow-hidden rounded-2xl border border-line @4xl:block [@media(hover:none)]:overflow-x-auto">
        <table ref={slide.tableRef} style={{ transform: `translateX(-${slide.shift}px)` }} className="w-full min-w-[98rem] table-fixed border-collapse text-left transition-transform duration-500 ease-out motion-reduce:transition-none">
          <caption className="sr-only">Incidents found, newest first</caption>
          <colgroup>
            {COLS.map((c) => <col key={c.key} style={{ width: `${c.rem}rem` }} />)}
            <col style={{ width: `${OPEN_REM}rem` }} />
          </colgroup>
          <thead>
            <tr className="bg-primary-500/[0.07] text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft">
              {COLS.map((c) => <th key={c.key} scope="col" className="px-4 py-3">{c.label}</th>)}
              <th scope="col" className="px-2 py-3"><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((i, n) => {
              const at = when(i.reportedOn);
              const dept = incidentDepartment(i);
              return (
                <tr key={i.id} {...slide.rowProps} onClick={() => open(i.id)} style={{ animationDelay: `${Math.min(n, 12) * 28}ms` }} className={cn("row-in group cursor-pointer transition-colors hover:bg-primary-500/[0.07]", PRIORITY_STYLE[priorityLevel(i.priority)].edge)}>
                  <td className="px-4 py-3.5 align-middle">
                    <Link href={`/incidents/${i.id}`} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="block truncate font-mono text-sm font-bold text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">
                      #{i.id}
                    </Link>
                    <span className="block truncate text-sm font-semibold text-ink">{i.incidentType?.name || "Incident"}</span>
                    {i.jobTitle && <span className="block truncate text-xs text-ink-soft">{i.jobTitle}</span>}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <span className="block truncate text-sm font-semibold text-ink">{i.requestor?.name || "—"}</span>
                    <OnBehalfTag incident={i} className="mt-1" />
                  </td>
                  <td className="px-4 py-3.5 align-middle"><span className="line-clamp-2 break-words text-sm text-ink">{dept || "—"}</span></td>
                  <td className="px-4 py-3.5 align-middle"><span className="line-clamp-2 break-words text-sm text-ink">{placeLabel(i.location) || "—"}</span></td>
                  <td className="px-4 py-3.5 align-middle"><PriorityMark priority={i.priority} /></td>
                  <td className="px-4 py-3.5 align-middle"><StatusBadge status={i.status} wrap /></td>
                  <td className="px-4 py-3.5 align-middle">
                    <span className="block text-sm font-semibold text-ink">{at.toFormat("dd MMM yyyy")}</span>
                    <span className="block text-xs text-ink-soft">{at.toFormat("h:mm a")}</span>
                  </td>
                  <td className="px-4 py-3.5 align-middle"><span title={i.receivedBy ?? undefined} className="line-clamp-2 break-words text-sm text-ink">{i.receivedBy || "—"}</span></td>
                  <td className="px-4 py-3.5 align-middle"><span title={i.lastCommentBy ?? undefined} className="line-clamp-2 break-words text-sm text-ink">{i.lastCommentBy || "—"}</span></td>
                  <td className="px-2 py-3.5 text-right align-middle">
                    <ChevronRight aria-hidden className="ml-auto size-5 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-300" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* not enough room: cards, two across once there is room for two */}
      <ul className="grid gap-3 @2xl:grid-cols-2 @4xl:hidden">
        {list.map((i, n) => {
          const at = when(i.reportedOn);
          return (
            <li key={i.id} className="row-in" style={{ animationDelay: `${Math.min(n, 12) * 28}ms` }}>
              <article onClick={() => open(i.id)} className={cn("tile press group h-full cursor-pointer rounded-2xl p-4 transition hover:border-sky-400/55 dark:hover:bg-white/[0.08]", PRIORITY_STYLE[priorityLevel(i.priority)].cardEdge)}>
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status={i.status} />
                  <span className="text-xs font-medium text-ink-soft">{at.toFormat("dd MMM yyyy, h:mm a")}</span>
                </div>
                <Link href={`/incidents/${i.id}`} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="mt-3 block break-all font-mono text-sm font-bold text-primary-700 hover:underline dark:text-primary-300">#{i.id}</Link>
                <h3 className="text-base font-bold text-ink">{i.incidentType?.name || "Incident"}</h3>
                {i.jobTitle && <p className="mt-0.5 line-clamp-2 text-sm text-ink-soft">{i.jobTitle}</p>}
                <OnBehalfTag incident={i} className="mt-2" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                  <span className="min-w-0 truncate font-semibold text-ink">{i.requestor?.name || "—"}</span>
                  <PriorityMark priority={i.priority} className="text-xs" />
                  {i.location && <span className="flex min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{placeLabel(i.location)}</span></span>}
                </div>
                {(incidentDepartment(i) || i.receivedBy || i.lastCommentBy) && (
                  <dl className="mt-2 grid gap-x-4 gap-y-0.5 text-xs text-ink-soft">
                    {incidentDepartment(i) && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Department</dt><dd className="min-w-0 truncate text-ink">{incidentDepartment(i)}</dd></div>}
                    {i.receivedBy && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Call received by</dt><dd className="min-w-0 truncate text-ink">{i.receivedBy}</dd></div>}
                    {i.lastCommentBy && <div className="flex gap-1.5"><dt className="shrink-0 font-semibold">Last comment by</dt><dd className="min-w-0 truncate text-ink">{i.lastCommentBy}</dd></div>}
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
