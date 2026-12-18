// components/incident/details/LifecycleBar.tsx
// WHERE THE INCIDENT STANDS, drawn as a FORK: Raised and In progress on one line (the first half of the width), then the line splits into two parallel lines (the second half): one ends at Resolved (above), the other at Closed (below). They are two different endings, so each carries one plain line that tells them apart (rule and words: lib/incident-view-rules.ts lifecycle, ENDING_HINTS). The ending reached gets the tick, the other stays empty. Everything is placed by percentages and rem, so it fits any width.
import * as React from "react";
import { Check } from "lucide-react";
import { lifecycle, type LifecycleStep, type StepState } from "@/lib/incident-view-rules";
import { cn } from "dsp-shared/cn";

const DOT = "absolute z-10 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-bold transition";
const dotLook = (state: StepState) => cn(
  state === "done" && "bg-primary-600 text-white",
  state === "current" && "bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-[0_0_0_0.3rem_rgb(14_165_233/0.25)]",
  state === "upcoming" && "border-2 border-line bg-card-solid text-ink-soft",
);
const wordLook = (state: StepState) => (state === "current" ? "font-bold text-ink" : state === "done" ? "font-semibold text-ink" : "font-medium text-ink-soft");
const line = (on: boolean) => cn("[stroke-width:0.125rem] [vector-effect:non-scaling-stroke] fill-none", on ? "stroke-primary-500" : "stroke-line");

export function LifecycleBar({ status, className }: { status: string; className?: string }) {
  const [raised, progress, resolved, closed] = lifecycle(status);
  const ended = resolved.state === "done" || closed.state === "done";
  const mark = (s: LifecycleStep, n: number) => (s.state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden /> : s.state === "current" ? n : null);
  return (
    <ol aria-label="Progress of the incident" className={cn("relative mx-auto h-[10.5rem] w-full max-w-[34rem]", className)}>
      {/* the drawing area: the first half is the single line, the second half is the two branches */}
      <li aria-hidden className="absolute inset-y-0 left-[2.5rem] right-[8.5rem] list-none">
        <span className={cn("absolute left-0 top-1/2 h-0.5 w-1/2 -translate-y-1/2 rounded-full", raised.state === "done" ? "bg-primary-500" : "bg-line")} />
        <svg className="absolute inset-y-0 left-1/2 h-full w-1/2 overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 50 C25 50 25 22 50 22 L100 22" className={line(resolved.state === "done")} />
          <path d="M0 50 C25 50 25 78 50 78 L100 78" className={line(closed.state === "done")} />
          {/* the stretch from In progress to the fork: lit once the incident has ended (drawn over the branch that was not taken) */}
          {ended && <path d={resolved.state === "done" ? "M0 50 C25 50 25 22 50 22 L100 22" : "M0 50 C25 50 25 78 50 78 L100 78"} className={line(true)} />}
        </svg>
      </li>
      <li aria-current={raised.state === "current" ? "step" : undefined} className="absolute left-[2.5rem] top-1/2 list-none">
        <span className={cn(DOT, dotLook(raised.state))}>{mark(raised, 1)}</span>
        <span className={cn("absolute left-1/2 top-4 mt-1 w-[6rem] -translate-x-1/2 text-center text-xs leading-tight", wordLook(raised.state))}>{raised.label}</span>
      </li>
      <li aria-current={progress.state === "current" ? "step" : undefined} className="absolute left-[calc(2.5rem+(100%-11rem)/2)] top-1/2 list-none">
        <span className={cn(DOT, dotLook(progress.state))}>{mark(progress, 2)}</span>
        <span className={cn("absolute left-1/2 top-4 mt-1 w-[7rem] -translate-x-1/2 text-center text-xs leading-tight", wordLook(progress.state))}>{progress.label}</span>
      </li>
      {[{ s: resolved, top: "top-[22%]" }, { s: closed, top: "top-[78%]" }].map(({ s, top }) => (
        <li key={s.key} aria-current={s.state === "done" ? "step" : undefined} className={cn("absolute left-[calc(100%-8.5rem)] list-none", top)}>
          <span className={cn(DOT, dotLook(s.state))}>{mark(s, 0)}</span>
          <span className="absolute left-5 top-0 w-[7rem] -translate-y-1/2 pl-1 leading-tight">
            <span className={cn("block text-xs", wordLook(s.state))}>{s.label}</span>
            <span className="mt-0.5 block text-[0.7rem] font-medium leading-snug text-ink-soft">{s.hint}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
