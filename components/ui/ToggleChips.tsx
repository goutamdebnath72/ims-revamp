"use client";

// components/ui/ToggleChips.tsx
// A row of chips of which any number are lit: every choice is in sight, one press lights it, a second press puts it out. Toggle buttons underneath (aria-pressed; Tab moves, Space or Enter presses), so a screen reader says "High, toggle button, pressed".
// `values` is the list of lit choices; `onToggle` is told which chip was pressed (the caller decides what the new set is, so the set's rules stay in one tested place).
import * as React from "react";
import { cn } from "dsp-shared/cn";
import { chipClass, type ChipOption } from "./ChoiceChips";

export function ToggleChips({ label, values, options, onToggle, className }: { label: string; values: readonly string[]; options: ChipOption[]; onToggle: (value: string) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap items-center gap-2", className)}>
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onToggle(o.value)} className={chipClass(on)}>
            {o.dot && <span aria-hidden className={cn("size-2 rounded-full", o.dot)} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
