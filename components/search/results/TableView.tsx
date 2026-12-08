"use client";

// components/search/results/TableView.tsx
//
// THE TABLE VIEW (the first look of the page, kept exactly as it was approved): a table when the list has room for it (56 rem of its own width, a container query, so it does not matter whether the window is wide or the window is narrow with a sidebar beside it), and cards when it has not (one set of rows, two ways to draw them). A whole row opens the incident; the incident number inside it is a real link, so the keyboard, a middle click and
// "open in a new tab" work as on any link. All sizes are rem, the columns are shares of the width, long text is cut with an ellipsis, so the list looks the same on every monitor.
import * as React from "react";
import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import type { IncidentDTO } from "@/lib/types";
import { PriorityMark, StatusBadge, PRIORITY_STYLE, priorityLevel } from "@/components/incident";
import { cn } from "@/lib/cn";
import { useLoading } from "@/context/LoadingContext";
import { useOpenIncident, when } from "./shared";

/** The columns of the table, as shares of its width (they add up to 100). */
const COLS = [
  { key: "incident", label: "Incident", width: "w-[27%]" },
  { key: "requestor", label: "Requestor", width: "w-[18%]" },
  { key: "location", label: "Location", width: "w-[14%]" },
  { key: "priority", label: "Priority", width: "w-[10%]" },
  { key: "status", label: "Status", width: "w-[16%]" },
  { key: "reported", label: "Reported", width: "w-[15%]" },
] as const;

export function TableView({ rows }: { rows: IncidentDTO[] }) {
  const open = useOpenIncident();
  const { setIsLoading } = useLoading();
  const list = rows.filter((r) => r && r.id);
  return (
    <div className="@container">
      {/* room for it: the table */}
      <div className="hidden overflow-hidden rounded-2xl border border-line @4xl:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Incidents found, newest first</caption>
          <thead>
            <tr className="bg-primary-500/[0.07] text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-ink-soft">
              {COLS.map((c) => <th key={c.key} scope="col" className={`${c.width} px-4 py-3`}>{c.label}</th>)}
              <th scope="col" className="w-[3.5rem] px-2 py-3"><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((i, n) => {
              const at = when(i.reportedOn);
              return (
                <tr key={i.id} onClick={() => open(i.id)} style={{ animationDelay: `${Math.min(n, 12) * 28}ms` }} className={cn("row-in group cursor-pointer transition-colors hover:bg-primary-500/[0.07]", PRIORITY_STYLE[priorityLevel(i.priority)].edge)}>
                  <td className="px-4 py-3.5 align-middle">
                    <Link href={`/incidents/${i.id}`} onClick={(e) => { e.stopPropagation(); setIsLoading(true); }} className="block truncate font-mono text-sm font-bold text-primary-700 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">
                      #{i.id}
                    </Link>
                    <span className="block truncate text-sm font-semibold text-ink">{i.incidentType?.name || "Incident"}</span>
                    {i.jobTitle && <span className="block truncate text-xs text-ink-soft">{i.jobTitle}</span>}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <span className="block truncate text-sm font-semibold text-ink">{i.requestor?.name || "—"}</span>
                    {i.requestor?.department?.name && <span className="block truncate text-xs text-ink-soft">{i.requestor.department.name}</span>}
                  </td>
                  <td className="px-4 py-3.5 align-middle"><span className="block truncate text-sm text-ink">{i.location || "—"}</span></td>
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
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                  <span className="min-w-0 truncate font-semibold text-ink">{i.requestor?.name || "—"}</span>
                  <PriorityMark priority={i.priority} className="text-xs" />
                  {i.location && <span className="flex min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{i.location}</span></span>}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
