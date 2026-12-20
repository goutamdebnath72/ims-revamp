"use client";

// components/raise/connectivity/PcStartQuestion.tsx
//
// "DOES THE PC START PROPERLY?" as a screen piece (the rules and the words: lib/pc-start.ts), asked first by the Network / Internet self-check and by the CCTV self-check's PC branch.
//   <PcStartQuestion />  the question: Windows loads and the desktop appears, or it does not
//   <PcStartResult />    the card shown when it does not: not a network fault, ETL looks at it first

import { MonitorCheck, MonitorOff } from "lucide-react";
import { OutcomeGroup } from "@/components/raise/outcome";
import { STEP_NOTE_INDENT, StepTitle } from "@/components/raise/shared/StepTitle";
import { ChoiceCard, MrsPaxChips } from "@/components/raise/connectivity/PowerQuestions";
import { PC_NOT_STARTING_HEADLINE, pcNotStartingAdvice, type PcStartAnswer } from "@/lib/pc-start";

export interface PcStartQuestionProps {
  /** The number the screen gives the question ("1."). */
  number: number;
  /** Which PC is meant, as a sentence that ends the line, e.g. "Go to the Windows PC that has the problem (it may be a different PC from the one you are using for this form)." */
  lead: string;
  value: PcStartAnswer;
  /** Pressing the chosen answer again clears it: the caller toggles. */
  onChange: (next: Exclude<PcStartAnswer, "">) => void;
  id?: string;
}

export function PcStartQuestion({ number, lead, value, onChange, id }: PcStartQuestionProps) {
  return (
    <div id={id}>
      <StepTitle number={number}>
        {lead} Does it start properly: Windows loads and the desktop (icons and taskbar) appears? <span className="text-red-500">*</span>
      </StepTitle>
      <p className={`mt-0.5 ${STEP_NOTE_INDENT} text-[0.75rem] leading-relaxed text-ink-soft`}>
        Answer No if it stays on a black screen, a logo or an error message, or restarts again and again.
      </p>
      <OutcomeGroup value={value} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <ChoiceCard chosen={value === "ok"} onClick={() => onChange("ok")} icon={<MonitorCheck className="size-4" />} title="Yes, the desktop appears" note="Windows has loaded and the icons and the taskbar are on the screen." />
        <ChoiceCard chosen={value === "broken"} onClick={() => onChange("broken")} icon={<MonitorOff className="size-4" />} title="No, it does not start properly" note="Black screen, logo or error message, restarts again and again, or no desktop after signing in." />
      </OutcomeGroup>
    </div>
  );
}

/** The result card for a PC that does not start (amber, like the other "not the network" results): two short lines and ETL's PAX numbers. */
export function PcStartResult({ id, pax }: { id?: string; pax: readonly string[] }) {
  return (
    <div id={id} className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 dark:border-amber-400/45">
      <div className="space-y-1.5 text-[0.8125rem] leading-relaxed text-ink">
        <p className="font-bold">{PC_NOT_STARTING_HEADLINE}</p>
        <p className="text-ink-soft">{pcNotStartingAdvice(pax)}</p>
        <MrsPaxChips pax={pax} label="PAX No. of ETL -" />
      </div>
    </div>
  );
}
