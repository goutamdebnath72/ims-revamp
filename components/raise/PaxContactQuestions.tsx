// components/raise/PaxContactQuestions.tsx
// The questions under the Contact Number box, once a number is typed (owner, 2026-12-23): "Is the PAX active?" with a Yes/No slider on the right (green yes, red no); only after Yes, "Are you available to take a call from C&IT on this number?" with a second slider. A No on either means he must give another number.
// The slider is the one shared SlideSwitch (dsp-shared); until he answers it shows no thumb. Rules and words stored with the incident: lib/raise-pax-answers.ts.
import * as React from "react";
import SlideSwitch from "dsp-shared/SlideSwitch";
import { cn } from "dsp-shared/cn";
import type { Choice } from "@/lib/raise-pax-answers";

const YES_NO = [{ value: "no" as const, label: "No" }, { value: "yes" as const, label: "Yes" }];

function Question({ name, title, hint, choice, onChoice, ifNo, error }: { name: string; title: string; hint: string; choice: Choice; onChoice: (yes: boolean) => void; ifNo: string; error?: string }) {
  return (
    <div className={cn("rounded-xl border px-3.5 py-2.5 transition", choice === "yes" ? "border-emerald-500/45 bg-emerald-500/10 dark:border-emerald-400/45 dark:bg-emerald-500/12" : choice === "no" ? "border-rose-500/45 bg-rose-500/10 dark:border-rose-400/45 dark:bg-rose-500/12" : "border-line bg-white/70 dark:bg-white/[0.04]")}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-[0.8125rem] leading-snug">
          <p id={`${name}-q`} className="font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-ink-soft">{hint}</p>
        </div>
        <SlideSwitch<"yes" | "no"> ariaLabel={title} size="sm" tone={choice === "no" ? "rose" : "emerald"} options={YES_NO} value={choice as "yes" | "no"} onChange={(v) => onChoice(v === "yes")} className="shrink-0" />
      </div>
      {choice === "no" && <p className="mt-1.5 text-[0.8125rem] font-semibold text-rose-700 dark:text-rose-300">{ifNo}</p>}
      {error && choice !== "no" && <p role="alert" className="mt-1.5 text-[0.8125rem] font-semibold text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}

export function PaxContactQuestions({ askActive, active, onActive, showAvailable, available, onAvailable, forOther, activeError, availableError }: { askActive: boolean; active: Choice; onActive: (yes: boolean) => void; showAvailable: boolean; available: Choice; onAvailable: (yes: boolean) => void; /** raised for somebody else: the raiser confirms for that person */ forOther?: boolean; activeError?: string; availableError?: string }) {
  return (
    <div className="mt-2.5 space-y-2">
      {askActive && (
        <Question name="paxActive" title="Is the PAX active?" hint="The PAX should not be dead." choice={active} onChoice={onActive} ifNo="Then give another PAX (or the CUG number of a relevant executive) that works." error={activeError} />
      )}
      {showAvailable && (
        <Question name="paxAvailable" title={forOther ? "Is the person available to take the call from C&IT on this number?" : "Are you available to take a call from C&IT on this number?"} hint={forOther ? "C&IT calls this number to solve this incident. You are confirming it for the person it is about." : "C&IT calls this number to solve your incident."} choice={available} onChoice={onAvailable} ifNo={forOther ? "Then give another number where the person will be available." : "Then give another PAX (or the CUG number of a relevant executive) where you will be."} error={availableError} />
      )}
    </div>
  );
}
