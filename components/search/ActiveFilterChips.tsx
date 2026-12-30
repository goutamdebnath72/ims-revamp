// components/search/ActiveFilterChips.tsx
// What the search that is on screen was filtered by, as chips; the cross on a chip takes that one filter out and searches again.
import * as React from "react";
import { X } from "lucide-react";
import type { ActiveFilter } from "@/lib/search-rules";

export function ActiveFilterChips({ filters, onRemove, disabled }: { filters: ActiveFilter[]; onRemove: (filter: ActiveFilter) => void; disabled?: boolean }) {
  if (filters.length === 0) return null;
  return (
    <ul aria-label="Filters in use" className="flex flex-wrap items-center gap-2">
      {filters.map((f) => (
        <li key={f.key}>
          <span className="chip inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 py-1 pl-3 pr-1 text-xs text-ink">
            <span className="font-semibold text-ink-soft">{f.label}</span>
            <span className="font-bold">{f.value}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemove(f)}
              aria-label={`Remove the ${f.label} filter`}
              className="dsp-tap grid size-6 cursor-pointer place-items-center rounded-full text-ink-soft transition hover:bg-red-500/15 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:text-red-300"
            >
              <X className="size-3.5" />
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
