"use client";

// components/ui/Rating.tsx
// A row of stars. With `onChange` it is a choice (radio buttons underneath: arrow keys move, the screen reader says "3 of 5"); without it, it only shows a value (an image with the text "4 out of 5"). Sizes are rem, so the stars grow with the screen like all else.
import * as React from "react";
import { Star } from "lucide-react";
import { cn } from "dsp-shared/cn";

export function Rating({ value, onChange, max = 5, label = "Rating", muted, className }: { value: number; onChange?: (value: number) => void; max?: number; label?: string; /** grey instead of gold: an earlier rating that is not the final one */ muted?: boolean; className?: string }) {
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  const gold = muted ? "fill-ink-soft/50 text-ink-soft/50" : "fill-amber-400 text-amber-500";
  const hollow = "text-ink-soft/40";
  if (!onChange) {
    return (
      <span role="img" aria-label={`${label}: ${value} out of ${max}`} className={cn("inline-flex items-center gap-0.5", className)}>
        {stars.map((s) => <Star key={s} aria-hidden className={cn("size-4", s <= value ? gold : hollow)} />)}
      </span>
    );
  }
  const move = (step: number) => onChange(Math.min(max, Math.max(1, value + step)));
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex items-center gap-1", className)}>
      {stars.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={s === value}
          aria-label={`${s} of ${max}`}
          tabIndex={s === value ? 0 : -1}
          onClick={() => onChange(s)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); move(1); }
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); move(-1); }
          }}
          className="press cursor-pointer rounded-lg p-1 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          <Star aria-hidden className={cn("size-7 transition-colors", s <= value ? gold : hollow)} />
        </button>
      ))}
    </div>
  );
}
