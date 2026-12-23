"use client";

// components/incident/details/RaisedAt.tsx
//
// THE DATE AND TIME AN INCIDENT WAS RAISED, the first and loudest thing on its page, for every incident of every type (my rule, 2026-12-23: when it happened is what the administrator reads first). Shown in IST (components/search/results/shared `when`).
import { CalendarClock } from "lucide-react";
import { when } from "@/components/search/results/shared";

export function RaisedAt({ reportedOn }: { reportedOn: string | Date }) {
  const at = when(reportedOn);
  return (
    <time
      dateTime={at.toISO() ?? undefined}
      className="inline-flex items-center gap-3 rounded-2xl border border-amber-500/50 bg-gradient-to-br from-amber-400/25 via-amber-400/10 to-transparent py-1.5 pl-1.5 pr-4 shadow-[0_0.5rem_1.5rem_-0.9rem_rgb(245_158_11/0.8)] dark:border-amber-400/45"
    >
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500 text-white shadow-[0_0.375rem_1rem_-0.375rem_rgb(217_119_6/0.9)] dark:bg-amber-500 [&>svg]:size-5">
        <CalendarClock />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[0.625rem] font-extrabold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">Raised on</span>
        <span className="font-heading text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          {at.toFormat("ccc, dd MMM yyyy")}
          <span className="mx-2 text-amber-600 dark:text-amber-300" aria-hidden>·</span>
          <span className="text-amber-700 dark:text-amber-300">{at.toFormat("h:mm a")}</span>
        </span>
      </span>
    </time>
  );
}
