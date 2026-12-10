// components/incident/details/LifecycleBar.tsx
// WHERE THE INCIDENT STANDS: Raised, In progress (or the team it waits for), Resolved, Closed, as a line of four steps. The rule is lib/incident-view-rules.ts (lifecycle); this only draws it. Steps share the width equally and their words wrap, so it fits any width.
import * as React from "react";
import { Check } from "lucide-react";
import { lifecycle } from "@/lib/incident-view-rules";
import { cn } from "dsp-shared/cn";

export function LifecycleBar({ status, className }: { status: string; className?: string }) {
  const steps = lifecycle(status);
  return (
    <ol aria-label="Progress of the incident" className={cn("flex items-start", className)}>
      {steps.map((s, i) => (
        <li key={s.key} aria-current={s.state === "current" ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
          {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-[0.875rem] h-0.5 w-full -translate-y-1/2 rounded-full", s.state === "upcoming" ? "bg-line" : "bg-primary-500")} />}
          <span className={cn("relative z-10 grid size-7 place-items-center rounded-full text-xs font-bold transition",
            s.state === "done" && "bg-primary-600 text-white",
            s.state === "current" && "bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-[0_0_0_0.3rem_rgb(14_165_233/0.25)]",
            s.state === "upcoming" && "border-2 border-line bg-card-solid text-ink-soft")}>
            {s.state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
          </span>
          <span className={cn("mt-2 px-1 text-xs leading-tight", s.state === "current" ? "font-bold text-ink" : s.state === "done" ? "font-semibold text-ink-soft" : "font-medium text-ink-soft")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
