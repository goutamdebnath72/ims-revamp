// components/search/ResultsSkeleton.tsx
// The rows of the results while they are on their way: the same shape as the real rows, so nothing jumps when they arrive.
import * as React from "react";
import { Skeleton } from "@/components/ui";

export function ResultsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading incidents" className="overflow-hidden rounded-2xl border border-line">
      <span className="sr-only">Loading incidents…</span>
      <ul className="divide-y divide-line">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex items-center gap-4 px-4 py-4">
            <div className="min-w-0 flex-[3] space-y-2"><Skeleton className="h-3.5 w-2/5" /><Skeleton className="h-3 w-3/5" /></div>
            <div className="hidden min-w-0 flex-[2] space-y-2 lg:block"><Skeleton className="h-3.5 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>
            <Skeleton className="hidden h-3.5 flex-[1.4] lg:block" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
          </li>
        ))}
      </ul>
    </div>
  );
}
