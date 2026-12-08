"use client";

// components/search/SearchStates.tsx
// The pages of the results area that are not a list: before any search (with one-click first searches), a search that found nothing, and a search that failed.
import * as React from "react";
import { CalendarClock, FolderOpen, Search, SearchX, TriangleAlert, Zap, ArchiveRestore, CheckCheck } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";
import type { QuickStart } from "@/lib/search-rules";

const QUICK_ICON: Record<string, React.ReactNode> = {
  today: <Zap className="size-5" />, week: <CalendarClock className="size-5" />, open: <FolderOpen className="size-5" />,
  resolved: <CheckCheck className="size-5" />, closed: <ArchiveRestore className="size-5" />,
};

export function BeforeSearch({ quick, onQuick }: { quick: QuickStart[]; onQuick: (q: QuickStart) => void }) {
  return (
    <EmptyState
      icon={<Search />}
      level={2}
      title="Search the incident archive"
      actions={
        <ul className="grid w-[min(100%,42rem)] grid-cols-1 gap-3 sm:grid-cols-3">
          {quick.map((q) => (
            <li key={q.key}>
              <button type="button" onClick={() => onQuick(q)} className="tile press group flex h-full w-full cursor-pointer flex-col items-start gap-2 rounded-2xl p-4 text-left transition hover:border-sky-400/55 focus-visible:outline-2 focus-visible:outline-primary-500 dark:hover:bg-white/[0.08]">
                <span className="grid size-10 place-items-center rounded-xl bg-primary-500/12 text-primary-700 ring-1 ring-primary-500/30 transition group-hover:scale-105 dark:text-primary-300">{QUICK_ICON[q.key] ?? <Search className="size-5" />}</span>
                <span className="text-sm font-bold text-ink">{q.label}</span>
                <span className="text-xs text-ink-soft">{q.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      }
    >
      Type in the bar above, press a filter, or start with one of these.
    </EmptyState>
  );
}

export function NoResults({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState icon={<SearchX />} title="No incidents found" actions={<Button variant="secondary" onClick={onClear}>Clear all filters</Button>}>
      Nothing matches the filters you chose. Try a wider period, or take one of the filters above away.
    </EmptyState>
  );
}

export function SearchFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState tone="amber" icon={<TriangleAlert />} title="The search could not be completed" actions={<Button variant="primary" onClick={onRetry}>Try again</Button>}>
      The incident list did not load. Please check your connection and try again; if it keeps failing, tell the C&amp;IT help desk.
    </EmptyState>
  );
}
