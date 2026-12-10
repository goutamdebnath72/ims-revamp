"use client";

// components/ui/SegmentedControl.tsx
// A short row of exclusive choices drawn as one pill (radio buttons underneath: arrow keys move, the screen reader says "n of m"). For small sets such as "per page: 10 20 30 50".
import * as React from "react";
import { cn } from "dsp-shared/cn";

export interface SegmentOption<T extends string | number> { value: T; label?: React.ReactNode }

export function SegmentedControl<T extends string | number>({ value, options, onChange, label, disabled, className }: { value: T; options: SegmentOption<T>[]; onChange: (value: T) => void; label: string; disabled?: boolean; className?: string }) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const move = (from: number, step: number) => {
    const next = (from + step + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex items-center gap-0.5 rounded-2xl border border-line bg-card-solid/50 p-1", className)}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(i, 1); }
              else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(i, -1); }
            }}
            className={cn("min-w-9 cursor-pointer rounded-xl px-2.5 py-1.5 text-sm font-bold tabular-nums transition focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50",
              on ? "bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-[0_0.4rem_0.9rem_-0.4rem_rgb(2_132_199/0.8)]" : "text-ink-soft hover:bg-primary-500/10 hover:text-ink")}
          >
            {o.label ?? o.value}
          </button>
        );
      })}
    </div>
  );
}
