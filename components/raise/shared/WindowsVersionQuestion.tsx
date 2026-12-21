"use client";

// components/raise/shared/WindowsVersionQuestion.tsx
//
// "WHAT IS YOUR WINDOWS OS VERSION?" with the keyboard tip (Windows key + Pause/Break), written ONCE for every self-check that asks it (Biometric, SAP GUI Installation). The answers and the words are lib/windows-version.ts.
// The caller keeps the answer, gives the anchor id its own scroll/restore code uses, and may change the step letter ("A") and the question. With a letter it is the shared StepCard (the active step is lifted and has the thin rainbow).

import { KeyCap, WindowsKey } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { StepCard } from "@/components/raise/shared/StepCard";
import { WINDOWS_VERSION_CHOICES, WINDOWS_VERSION_HINT, type WindowsVersion } from "@/lib/windows-version";

export interface WindowsVersionQuestionProps {
  value: WindowsVersion;
  onChange: (next: Exclude<WindowsVersion, "">) => void;
  anchorId: string;
  /** The letter in the badge before the question ("A"); no badge when empty (the card around it already has its own number). */
  stepLabel?: string;
  question?: string;
}

export function WindowsVersionQuestion({ value, onChange, anchorId, stepLabel = "A", question = "What is your Windows OS version?" }: WindowsVersionQuestionProps) {
  // Keyboard shortcut tip: Windows key (four squares) + Pause/Break
  const tip = (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink">
      <span>Not sure? Press</span>
      <WindowsKey size="sm" />
      <span>+</span>
      <KeyCap size="sm">Pause / Break</KeyCap>
      <span className="text-ink-soft">{WINDOWS_VERSION_HINT}</span>
    </div>
  );
  const choices = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {WINDOWS_VERSION_CHOICES.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(c.value)}
          className={cn(
            "press cursor-pointer rounded-xl border px-3 py-2 text-left text-[0.75rem] font-bold transition",
            value === c.value
              ? c.old
                ? "border-amber-500/55 bg-amber-500/15 text-ink"
                : "border-primary-500/55 bg-primary-500/15 text-ink"
              : "border-line bg-white/80 text-ink-soft hover:text-ink dark:bg-white/[0.04]"
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
  const title = <>{question} <span className="text-red-500">*</span></>;

  // With a letter it is a step card of its own; without, it sits inside a card that already has its number (SAP GUI install).
  if (stepLabel) {
    return (
      <StepCard id={anchorId} number={stepLabel} title={title} aside={tip}>
        {choices}
      </StepCard>
    );
  }
  return (
    <div id={anchorId} className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.8125rem] font-bold text-ink">{title}</p>
        {tip}
      </div>
      {choices}
    </div>
  );
}
