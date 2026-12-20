"use client";

// components/raise/connectivity/PowerQuestions.tsx
//
// THE TWO POWER QUESTIONS of every network troubleshooting (the rules and the words of the log: lib/connectivity-power.ts), as screen pieces, so the CCTV self-check and the Network / Internet self-check ask them in the same way:
//   <ModemQuestion />        "Does this PC get its connection through a modem?" (restart it: off 30 seconds, on, about 2 minutes)
//   <SwitchPowerQuestion />  "Is there load shedding at the place of the network switch that serves this area?"  (yes -> the MRS department; see <MrsPaxChips />)
//   <MrsPaxChips />          the MRS department's PAX numbers, read from the PAX directory (useMrsPax.ts), in big chips
// and <ChoiceCard />, the card-shaped answer button they (and the CCTV questions) use.

import * as React from "react";
import { Cable, CircleHelp, Router, Zap, ZapOff } from "lucide-react";
import { OutcomeGroup } from "@/components/raise/outcome";
import { STEP_NOTE_INDENT, StepTitle } from "@/components/raise/shared/StepTitle";
import { MODEM_RESTART_STEPS, type ModemAnswer, type PowerAnswer } from "@/lib/connectivity-power";
import { cn } from "dsp-shared/cn";

const CHOICE_BASE = "press flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition";
const choiceClass = (chosen: boolean) =>
  cn(CHOICE_BASE, chosen ? "border-primary-500 bg-primary-500/12 text-ink ring-1 ring-primary-500/40" : "border-line bg-white/75 text-ink-soft hover:border-primary-500/45 hover:text-ink dark:bg-white/[0.04]");

export function ChoiceCard({ chosen, onClick, icon, title, note }: { chosen: boolean; onClick: () => void; icon: React.ReactNode; title: string; note: string }) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={choiceClass(chosen)}>
      <span className="mt-0.5 shrink-0 text-sky-600 dark:text-sky-300">{icon}</span>
      <span>
        <span className="block text-[0.8125rem] font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-[0.75rem] leading-snug text-ink-soft">{note}</span>
      </span>
    </button>
  );
}

const QUESTION_NOTE = `mt-0.5 ${STEP_NOTE_INDENT} text-[0.75rem] leading-relaxed text-ink-soft`;

export interface ModemQuestionProps {
  /** The number the screen gives the question ("5."). */
  number: number;
  value: ModemAnswer;
  /** Pressing the chosen answer again clears it: the caller toggles. */
  onChange: (next: Exclude<ModemAnswer, "">) => void;
  /** What the person looks at after the restart: the four PC items ("services", CCTV) or the whole network ("network", the Network / Internet check). */
  kind: "services" | "network";
  id?: string;
}

export function ModemQuestion({ number, value, onChange, kind, id }: ModemQuestionProps) {
  const looks = kind === "services" ? "the items above" : "the network";
  return (
    <div id={id}>
      <StepTitle number={number}>
        Does this PC get its connection through a modem? <span className="text-red-500">*</span>
      </StepTitle>
      <p className={QUESTION_NOTE}>
        A modem is a small box with blinking lights between the wall socket and the PC. After running for long it can hang and cut the PC off. <strong>{MODEM_RESTART_STEPS}</strong>, then try {looks} again.
      </p>
      <OutcomeGroup value={value} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <ChoiceCard chosen={value === "none"} onClick={() => onChange("none")} icon={<Cable className="size-4" />} title="No modem" note="A network cable goes straight to the wall socket or switch." />
        <ChoiceCard
          chosen={value === "fixed"}
          onClick={() => onChange("fixed")}
          icon={<Router className="size-4" />}
          title={kind === "services" ? "Modem restarted: all open now" : "Modem restarted: network is back"}
          note={kind === "services" ? "Everything opens on the PC after the restart." : "Everything works again after the restart."}
        />
        <ChoiceCard
          chosen={value === "not_fixed"}
          onClick={() => onChange("not_fixed")}
          icon={<Router className="size-4" />}
          title={kind === "services" ? "Modem restarted: still not open" : "Modem restarted: still down"}
          note={kind === "services" ? "Something still does not open after the restart." : "Nothing opens even after the restart."}
        />
      </OutcomeGroup>
    </div>
  );
}

export interface SwitchPowerQuestionProps {
  number: number;
  /** "this PC's area" or "the DVR's area". */
  whose: string;
  value: PowerAnswer;
  onChange: (next: Exclude<PowerAnswer, "">) => void;
  id?: string;
}

export function SwitchPowerQuestion({ number, whose, value, onChange, id }: SwitchPowerQuestionProps) {
  return (
    <div id={id}>
      <StepTitle number={number}>
        Is there load shedding at the place of the network switch that serves {whose}? <span className="text-red-500">*</span>
      </StepTitle>
      <p className={QUESTION_NOTE}>
        The network reaches an area through a switch, and the switch needs power too. When the switch&apos;s place has a power cut, the connection of the whole area is lost. Please ask at that place, or check with the MRS department.
      </p>
      <OutcomeGroup value={value} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <ChoiceCard chosen={value === "cut"} onClick={() => onChange("cut")} icon={<ZapOff className="size-4" />} title="Yes, power is off" note="Load shedding / no power where the switch is." />
        <ChoiceCard chosen={value === "on"} onClick={() => onChange("on")} icon={<Zap className="size-4" />} title="No, power is on" note="The switch's place has power." />
        <ChoiceCard chosen={value === "unknown"} onClick={() => onChange("unknown")} icon={<CircleHelp className="size-4" />} title="Could not find out" note="Nobody there could be reached." />
      </OutcomeGroup>
    </div>
  );
}

/** The MRS department's PAX numbers as big chips; nothing when none could be read (the advice then says where to find the number). */
export function MrsPaxChips({ pax, label = "MRS PAX:" }: { pax: readonly string[]; label?: string }) {
  if (pax.length === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 pt-0.5 text-[0.8125rem] font-bold">
      {label}
      {pax.map((n) => (
        <span key={n} className="rounded-lg bg-amber-500/25 px-2.5 py-0.5 font-mono text-[0.9375rem] text-amber-900 ring-1 ring-amber-500/50 dark:text-amber-200">{n}</span>
      ))}
    </p>
  );
}
