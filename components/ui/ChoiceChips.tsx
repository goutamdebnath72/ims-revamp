"use client";

// components/ui/ChoiceChips.tsx
// A row of chips of which one is lit (a pill slides to the chosen one, dsp-shared/SlideTrack): every choice is in sight (no dropdown to open), one press chooses it. Radio buttons underneath (arrow keys move, the screen reader says "n of m").
// `dot` gives a choice a small coloured mark. (For a row where several chips may be lit, see ToggleChips.) `allowClear`: pressing the lit chip again gives `clearValue` (for a filter that can be "off").
import * as React from "react";
import { cn } from "dsp-shared/cn";
import SlideTrack from "dsp-shared/SlideTrack"; // the one slow-motion sliding pill of all the apps

export interface ChipOption { value: string; label: string; dot?: string }

/** The look of one chip, shared with ToggleChips so a single-choice row and a several-choice row are the same family. */
export const CHIP_PILL = "rounded-full border border-primary-500/60 bg-primary-500/15 shadow-[0_0.35rem_1rem_-0.5rem_rgb(2_132_199/0.7)]";
/** `slide`: the chosen chip paints no look of its own, the sliding pill (CHIP_PILL) behind it is its look. */
export function chipClass(on: boolean, slide = false) {
  return cn("press inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500",
    on ? (slide ? "border-transparent text-ink" : "border-primary-500/60 bg-primary-500/15 text-ink shadow-[0_0.35rem_1rem_-0.5rem_rgb(2_132_199/0.7)]") : "border-line bg-card-solid/50 text-ink-soft hover:border-primary-500/40 hover:text-ink");
}

export function ChoiceChips({ label, value, options, onChange, allowClear, clearValue = "any", className }: { label: string; value: string; options: ChipOption[]; onChange: (value: string) => void; allowClear?: boolean; clearValue?: string; className?: string }) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const move = (from: number, step: number) => {
    const next = (from + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <SlideTrack role="radiogroup" aria-label={label} className={cn("flex flex-wrap items-center gap-2", className)} pillClassName={CHIP_PILL}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            data-slide-item
            role="radio"
            aria-checked={on}
            tabIndex={on || (!options.some((x) => x.value === value) && i === 0) ? 0 : -1}
            onClick={() => onChange(on && allowClear ? clearValue : o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
              else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
            }}
            className={chipClass(on, true)}
          >
            {o.dot && <span aria-hidden className={cn("size-2 rounded-full", o.dot)} />}
            {o.label}
          </button>
        );
      })}
    </SlideTrack>
  );
}
