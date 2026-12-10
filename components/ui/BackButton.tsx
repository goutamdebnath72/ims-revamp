"use client";

// components/ui/BackButton.tsx
// THE BACK BUTTON of every page where going back means something: a round icon button with a clear "<" (chevron-left), always in the same place, to the left of the page's title (PageHeader's `back` slot). It only looks and calls `onClick`; where it goes is decided by hooks/useBack.ts.
// Written with no IMS import, so that it can move to dsp-shared for the other two apps.
import * as React from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "dsp-shared/cn";

export function BackButton({ onClick, label = "Back", className }: { onClick: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("press group grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-card-solid/70 text-ink shadow-[0_0.5rem_1.25rem_-0.75rem_rgb(3_105_161/0.5)] transition hover:border-primary-500/55 hover:bg-primary-500/10 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 dark:hover:text-primary-300", className)}
    >
      <ChevronLeft className="size-6 transition-transform group-hover:-translate-x-0.5" strokeWidth={2.5} aria-hidden />
    </button>
  );
}
