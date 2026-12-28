"use client";

// components/ui/SegmentedControl.tsx
// A short row of exclusive choices drawn as one pill (the chosen one is marked by a pill that slides to it, dsp-shared/SlideTrack) (radio buttons underneath: arrow keys move, the screen reader says "n of m"). For small sets such as "per page: 10 20 30 50".
import * as React from "react";
import { cn } from "dsp-shared/cn";
import SlideTrack from "dsp-shared/SlideTrack"; // the one slow-motion sliding pill of all the apps

/** An option may carry a colour (a "tone") so that the choice reads at a glance: its text is tinted, and chosen it fills with that colour (Clear / Doubtful on the first reply). No tone: the usual blue. */
export type SegmentTone = "success" | "warning";
export interface SegmentOption<T extends string | number> { value: T; label?: React.ReactNode; tone?: SegmentTone }

/** The pill behind the chosen choice (it slides there); the text of the chosen choice is white in every tone. */
const PILL: Record<SegmentTone | "plain", string> = {
  success: "bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-[0_0.4rem_0.9rem_-0.4rem_rgb(5_150_105/0.8)]",
  warning: "bg-gradient-to-br from-amber-400 to-amber-600 shadow-[0_0.4rem_0.9rem_-0.4rem_rgb(217_119_6/0.8)]",
  plain: "bg-gradient-to-br from-primary-500 to-primary-700 shadow-[0_0.4rem_0.9rem_-0.4rem_rgb(2_132_199/0.8)]",
};
const OFF: Record<SegmentTone, string> = {
  success: "text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300",
  warning: "text-amber-700 hover:bg-amber-500/15 dark:text-amber-300",
};

export function SegmentedControl<T extends string | number>({ value, options, onChange, label, disabled, className }: { value: T; options: SegmentOption<T>[]; onChange: (value: T) => void; label: string; disabled?: boolean; className?: string }) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const move = (from: number, step: number) => {
    const next = (from + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <SlideTrack role="radiogroup" aria-label={label} className={cn("inline-flex items-center gap-0.5 rounded-2xl border border-line bg-card-solid/50 p-1", className)} pillClassName="rounded-xl">
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            data-slide-item
            data-slide-pill={PILL[o.tone ?? "plain"]}
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
              else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
            }}
            className={cn("min-w-9 cursor-pointer rounded-xl px-2.5 py-1.5 text-sm font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50",
              on ? "text-white" : (o.tone ? OFF[o.tone] : "text-ink-soft hover:bg-primary-500/10 hover:text-ink"))}
          >
            {o.label ?? o.value}
          </button>
        );
      })}
    </SlideTrack>
  );
}
