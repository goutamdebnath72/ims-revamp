"use client";

// components/raise/shared/SelfCheckWayOut.tsx
//
// THE WAY OUT OF A SELF-CHECK, ONE MODULE for every check that has it (my request, 2026-12-28): the Network, the Biometric (BAMS) and the CCTV checks. The rules and the log lines are lib/self-check-way-out.ts; read its header.
// How a check uses it (three steps, the same in each):
//   1. const wayOut = useWayOut("cctv", isAdmin);   it holds mode / skipConfirmed / skipNote, takes the way out away from an admin or sup-admin, and `wayOut.restore(draft)` reads them back from a saved draft;
//   2. in the check's header put <WayOutSwitch wayOut={wayOut} /> (it draws nothing for an admin); where the check's questions stand put  {wayOut.skipping ? <WayOutPanel wayOut={wayOut} /> : (the questions)};
//   3. tell the form  wayOut.skipping ? wayOut.state : (the check's own state)  and keep wayOut.mode / skipConfirmed / skipNote in the draft snapshot.
// The switch is the shared SlideSwitch, so it slides with the same slow-motion spring as every other choice row: the thumb is the app's blue for the check and amber for the way out.

import * as React from "react";
import { Info, Sparkles, UserCheck } from "lucide-react";
import SlideSwitch from "dsp-shared/SlideSwitch";
import { cn } from "dsp-shared/cn";
import { Textarea } from "@/components/ui";
import { noWayOut } from "@/lib/phone-call";
import { INITIAL_WAY_OUT, readWayOut, wayOutState, type WayOutAnswers, type WayOutKind, type WayOutMode, type WayOutState } from "@/lib/self-check-way-out";

/** The words each check shows. (The log lines it writes are lib/self-check-way-out.ts.) */
const COPY: Record<WayOutKind, { switchLabel: string; ariaLabel: string; title: string; body: string; placeholder: string; box: string }> = {
  network: {
    switchLabel: "Request Visit Directly",
    ariaLabel: "Troubleshooting preference",
    title: "Direct Support Visit Option",
    body: "If you cannot do these checks on your PC now, you can still raise the complaint. The support team will call you or come to you.",
    placeholder: "Write here if you want (for example: I cannot use my PC now, please come to my seat)...",
    box: "I cannot do these checks now. Please raise this complaint and send help.",
  },
  biometric: {
    switchLabel: "Skip & Raise Directly",
    ariaLabel: "Biometric check preference",
    title: "Direct Support Option",
    body: "If you cannot do these checks now, tick the box below and raise the complaint directly.",
    placeholder: "Write here if you want (for example: I do not have my phone with me)...",
    box: "I cannot do these checks now. Please raise this Biometric complaint.",
  },
  cctv: {
    switchLabel: "Request Visit Directly",
    ariaLabel: "CCTV check preference",
    title: "Direct Support Visit Option",
    body: "If you cannot do these checks now (for example you are not at the DVR or at the PC that shows the cameras), you can still raise the complaint. The support team will call you or come to you.",
    placeholder: "Write here if you want (for example: I am away from the camera PC now, please call me on my number)...",
    box: "I cannot do these checks now. Please raise this CCTV complaint and send help.",
  },
};

export interface WayOut extends WayOutAnswers {
  kind: WayOutKind;
  /** The person raising is an admin or sup-admin: there is no way out (lib/phone-call.ts). */
  bound: boolean;
  /** The person has chosen the way out (never true for an admin). */
  skipping: boolean;
  /** What the check tells the form while the person is on the way out. */
  state: WayOutState;
  setMode: (mode: WayOutMode) => void;
  setSkipConfirmed: (v: boolean) => void;
  setSkipNote: (v: string) => void;
  /** Takes the three answers back from a saved draft. */
  restore: (draft: Partial<WayOutAnswers> | null | undefined) => void;
}

export function useWayOut(kind: WayOutKind, isAdmin: boolean): WayOut {
  const bound = noWayOut(isAdmin);
  const [answers, setAnswers] = React.useState<WayOutAnswers>(INITIAL_WAY_OUT);
  // an admin raising for a caller has no way out of the check, so a saved way out is put back to the check
  React.useEffect(() => {
    if (bound && answers.mode === "skip_visit") setAnswers((a) => ({ ...a, mode: "guided" }));
  }, [bound, answers.mode]);
  const setMode = React.useCallback((mode: WayOutMode) => setAnswers((a) => ({ ...a, mode })), []);
  const setSkipConfirmed = React.useCallback((skipConfirmed: boolean) => setAnswers((a) => ({ ...a, skipConfirmed })), []);
  const setSkipNote = React.useCallback((skipNote: string) => setAnswers((a) => ({ ...a, skipNote })), []);
  const restore = React.useCallback((draft: Partial<WayOutAnswers> | null | undefined) => setAnswers(readWayOut(draft, isAdmin)), [isAdmin]);
  const state = React.useMemo(() => wayOutState(kind, answers), [kind, answers]);
  return { kind, bound, skipping: !bound && answers.mode === "skip_visit", state, ...answers, setMode, setSkipConfirmed, setSkipNote, restore };
}

/** The "Quick Check / Request Visit Directly" switch for the check's header; it draws nothing for an admin or sup-admin. */
export function WayOutSwitch({ wayOut }: { wayOut: WayOut }) {
  if (wayOut.bound) return null;
  const c = COPY[wayOut.kind];
  return (
    <SlideSwitch<WayOutMode>
      ariaLabel={c.ariaLabel}
      size="sm"
      tone={wayOut.mode === "skip_visit" ? "amber" : "primary"}
      value={wayOut.mode}
      onChange={wayOut.setMode}
      options={[
        { value: "guided", label: "Quick Check", icon: <Sparkles className="size-3.5" /> },
        { value: "skip_visit", label: c.switchLabel, icon: <UserCheck className="size-3.5" /> },
      ]}
    />
  );
}

/** What stands where the check's questions stand once the person has chosen the way out: the note and the box to tick. */
export function WayOutPanel({ wayOut, id }: { wayOut: WayOut; id?: string }) {
  const c = COPY[wayOut.kind];
  return (
    <div id={id} className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 dark:border-amber-400/25 dark:bg-amber-950/30">
      <div className="flex items-start gap-2.5 text-[0.8125rem] leading-relaxed text-ink">
        <Info className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300" />
        <div>
          <p className="font-bold">{c.title}</p>
          <p className="mt-0.5 text-ink-soft">{c.body}</p>
        </div>
      </div>

      <Textarea rows={2} value={wayOut.skipNote} onChange={(e) => wayOut.setSkipNote(e.target.value)} placeholder={c.placeholder} aria-label="Optional note" />

      <label
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition",
          wayOut.skipConfirmed ? "border-emerald-500/45 bg-emerald-500/10 text-ink dark:border-emerald-400/45" : "border-line bg-white/75 text-ink/90 hover:border-amber-500/45 dark:bg-white/[0.04]",
        )}
      >
        <input type="checkbox" checked={wayOut.skipConfirmed} onChange={(e) => wayOut.setSkipConfirmed(e.target.checked)} className="mt-0.5 size-4 shrink-0 cursor-pointer accent-amber-600" />
        <span className="text-[0.8125rem] font-semibold leading-snug">{c.box}</span>
      </label>
    </div>
  );
}
