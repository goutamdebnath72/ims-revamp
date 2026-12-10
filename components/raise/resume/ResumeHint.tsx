"use client";

// components/raise/resume/ResumeHint.tsx
//
// The QUIET counterpart of ResumeAssurance, for steps where the network itself is down (total outage). The person is usually on ANOTHER, working PC and will restart the broken one,
// so this page just stays open; if instead this very PC lost the network, nothing can be saved, and a loud "Your work is saved" card would promise too much.
// It picks the true sentence from the live save state. Words: lib/resumeCopy.ts.

import { Info } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { headlineState, keepOpenHint, networkStepHint } from "@/lib/resumeCopy";
import { useResume } from "./ResumeContext";

/** variant "total-outage" (default): the network is down, a PC is being restarted. variant "keep-open": the person tries another browser and this page can simply stay open. */
export function ResumeHint({ variant = "total-outage", className }: { variant?: "total-outage" | "keep-open"; className?: string }) {
  const resume = useResume();
  // Outside a provider nothing is being saved, so say the cautious thing.
  const state = resume ? headlineState(resume.saveState) : "error";
  const text = variant === "keep-open" ? keepOpenHint(state) : networkStepHint(state, resume?.saveFailure ?? null);
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-lg border-l-4 border-sky-500/70 bg-sky-500/[0.07] px-3 py-2 text-[0.75rem] leading-relaxed text-ink-soft dark:bg-sky-950/25",
        className
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0 text-sky-600 dark:text-sky-300" aria-hidden />
      <span>{text}</span>
    </p>
  );
}
