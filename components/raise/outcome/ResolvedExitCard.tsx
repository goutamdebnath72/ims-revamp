// components/raise/outcome/ResolvedExitCard.tsx
//
// THE GREEN "IT IS FIXED" CARD of the Raise Incident troubleshooters, with THE one exit button. When any step is answered with "fixed", the person does not need an incident; this card says so and offers the single way out:
//   the exit button  - solid, large and still (no animation: the answer buttons above turn their colour border to ask for a choice, this one simply stands out). It clears the form AND the draft kept on the server, so nothing he selected is saved and
//                      he is not brought back to this page by his next sign-in (the 4-hour resume does not apply: the draft is deleted, RaiseIncidentForm.handleReset).
//   the small link   - "it stopped working again": takes the answer back and returns to the questions. It is deliberately a quiet text link so the exit stays the only prominent way out.
// Both the connectivity and the biometric troubleshooter use this one card.

import * as React from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";

export const EXIT_LABEL = "Done — Clear & Reset Form";
export const EXIT_NOTE = "This is the way out: nothing you selected is saved, and you will not be brought back to this page when you sign in again.";

export interface ResolvedExitCardProps {
  title: React.ReactNode;
  children: React.ReactNode;
  onExit: () => void;
  /** Takes the "fixed" answer back (the problem returned). */
  onUndo: () => void;
  undoLabel?: string;
}

export function ResolvedExitCard({ title, children, onExit, onUndo, undoLabel = "Wait — It stopped working again" }: ResolvedExitCardProps) {
  return (
    <div data-resolved-card="" className="space-y-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-4 dark:border-emerald-400/35 dark:bg-emerald-950/40">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
        <div>
          <p className="text-[0.875rem] font-bold text-ink">{title}</p>
          <div className="mt-0.5 text-[0.75rem] leading-relaxed text-ink-soft">{children}</div>
        </div>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-start gap-1.5">
          <Button type="button" size="lg" variant="success" onClick={onExit} data-resolved-exit="" className="gap-2.5 px-7 text-[0.9375rem] shadow-[0_0.75rem_1.75rem_-0.5rem_rgb(16_185_129/0.7)]">
            <RotateCcw className="size-4.5" />
            {EXIT_LABEL}
          </Button>
          <p className="max-w-md text-[0.6875rem] leading-snug text-ink-soft">{EXIT_NOTE}</p>
        </div>
        <button type="button" onClick={onUndo} data-resolved-undo="" className="cursor-pointer self-start whitespace-nowrap px-2 py-1 text-[0.75rem] font-semibold text-ink-soft underline hover:text-ink sm:self-center">
          {undoLabel}
        </button>
      </div>
    </div>
  );
}
