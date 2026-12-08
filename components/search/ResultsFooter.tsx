"use client";

// components/search/ResultsFooter.tsx
// Under the results: which rows are on this page, how many to show per page, and the page buttons. The arithmetic is lib/pagination.ts (an empty list says "No incidents", never "1-0 of 0").
import * as React from "react";
import { Pagination, SegmentedControl } from "@/components/ui";
import { pageSizeChoices, rangeOf } from "@/lib/pagination";

export function ResultsFooter({ page, pageSize, shown, total, totalPages, onPage, onPageSize, disabled }: { page: number; pageSize: number; shown: number; total: number; totalPages: number; onPage: (page: number) => void; onPageSize: (size: number) => void; disabled?: boolean }) {
  const range = rangeOf(page, pageSize, shown, total);
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <p className="text-sm text-ink-soft" aria-live="polite">
        {range.empty ? (
          <>No incidents</>
        ) : (
          <>Showing <strong className="font-bold text-ink">{range.from}–{range.to}</strong> of <strong className="font-bold text-ink">{range.total}</strong></>
        )}
      </p>
      <Pagination page={page} totalPages={totalPages} onPage={onPage} disabled={disabled} />
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-ink-soft">Per page</span>
        <SegmentedControl label="Incidents per page" value={pageSize} options={pageSizeChoices(pageSize).map((n) => ({ value: n }))} onChange={onPageSize} disabled={disabled} />
      </div>
    </div>
  );
}
