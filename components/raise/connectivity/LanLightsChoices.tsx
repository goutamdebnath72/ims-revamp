// components/raise/connectivity/LanLightsChoices.tsx
//
// THE FOUR ANSWER BOXES OF STEP 5 "what do the two small lights show?" (my request, 2026-12-24; the answers and their words: lib/lan-lights-answer.ts). Each box shows the two lights as they look in that case, so a person at the PC matches what they see with a picture, not with a sentence only.
// They are ONE answer with the buttons on the port picture (LanPortVisual): both call the same chooser of the troubleshooter, so they always agree.
import { cn } from "dsp-shared/cn";
import { LAN_LIGHTS_ANSWERS, type LanLightsChoice, type LanLightsOutcome } from "@/lib/lan-lights-answer";
import type { LanLightsTone } from "@/lib/lan-lights-knowledge";
import { LanLed } from "./LanLed";

/** The chosen look of a box, by tone (the same four tones as the admin's knowledge window). */
const CHOSEN: Record<LanLightsTone, string> = {
  rose: "border-rose-500/55 bg-rose-500/12 ring-1 ring-rose-500/25",
  amber: "border-amber-500/55 bg-amber-500/12 ring-1 ring-amber-500/25",
  violet: "border-violet-500/55 bg-violet-500/12 ring-1 ring-violet-500/25",
  emerald: "border-emerald-500/55 bg-emerald-500/12 ring-1 ring-emerald-500/25",
};

export function LanLightsChoices({ outcome, onOutcome }: { outcome: LanLightsOutcome; onOutcome: (next: LanLightsChoice) => void }) {
  return (
    <div role="group" aria-label="What the two lights show" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {LAN_LIGHTS_ANSWERS.map((a) => {
        const chosen = outcome === a.value;
        return (
          <button
            key={a.value}
            type="button"
            aria-pressed={chosen}
            onClick={() => onOutcome(a.value)}
            className={cn("press flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left transition", chosen ? cn(CHOSEN[a.tone], "text-ink") : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/4")}
          >
            {/* the two lights as they look in this case: upper (amber) above, lower (green) below */}
            <span aria-hidden className="mt-0.5 flex shrink-0 flex-col items-center gap-1.5 rounded-lg bg-slate-900 px-2 py-1.5 shadow-inner">
              <LanLed state={a.top} colour="amber" size="sm" />
              <LanLed state={a.bottom} colour="green" size="sm" />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.8125rem] font-bold text-ink">{a.title}</span>
              <span className="block text-[0.7rem] text-ink-soft">{a.text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
