"use client";

// components/ui/Pagination.tsx
// The page buttons under a list: previous, the page numbers (the current one lit, gaps as dots), next. It knows nothing about incidents; the arithmetic is lib/pagination.ts.
// Sizes are in rem only, so it scales with the screen like the rest of the page. Written without any IMS import, so that it can move to dsp-shared the day a second app needs it.
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageWindow } from "@/lib/pagination";
import { cn } from "dsp-shared/cn";

const BTN = "press grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-40";

export function Pagination({ page, totalPages, onPage, disabled, className }: { page: number; totalPages: number; onPage: (page: number) => void; disabled?: boolean; className?: string }) {
  if (totalPages <= 1) return null;
  const slots = pageWindow(page, totalPages);
  return (
    <nav aria-label="Pages" className={cn("flex items-center gap-1.5", className)}>
      <button type="button" aria-label="Previous page" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)} className={cn(BTN, "border-line bg-card-solid/60 text-ink hover:border-primary-500/50 hover:text-primary-700 dark:hover:text-primary-300")}>
        <ChevronLeft className="size-4" />
      </button>
      {slots.map((slot, i) =>
        slot === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="grid size-8 place-items-center text-ink-soft">…</span>
        ) : (
          <button
            key={slot}
            type="button"
            aria-label={`Page ${slot}`}
            aria-current={slot === page ? "page" : undefined}
            disabled={disabled}
            onClick={() => slot !== page && onPage(slot)}
            className={cn(BTN, slot === page
              ? "border-transparent bg-gradient-to-br from-primary-500 via-primary-600 to-primary-800 text-white shadow-[0_0.6rem_1.25rem_-0.5rem_rgb(2_132_199/0.8)]"
              : "border-line bg-card-solid/60 text-ink hover:border-primary-500/50 hover:text-primary-700 dark:hover:text-primary-300")}
          >
            {slot}
          </button>
        )
      )}
      <button type="button" aria-label="Next page" disabled={disabled || page >= totalPages} onClick={() => onPage(page + 1)} className={cn(BTN, "border-line bg-card-solid/60 text-ink hover:border-primary-500/50 hover:text-primary-700 dark:hover:text-primary-300")}>
        <ChevronRight className="size-4" />
      </button>
    </nav>
  );
}
