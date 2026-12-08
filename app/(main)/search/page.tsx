// app/(main)/search/page.tsx
//
// SEARCH & ARCHIVE. The page only puts its pieces together; each piece has one job and lives in its own file:
//   lib/search-rules.ts         who sees which boxes, the quick ranges, the filter chips          (pure, tested)
//   lib/pagination.ts           the arithmetic of the pages                                       (pure, tested)
//   components/search/*         the form, the chips, the footer, the empty pages
//   components/search/results/* the ways to draw the results (table, timeline), one file each, listed in views.tsx
//   components/incident/*       the status and priority look, shared with every other page that shows an incident
//   context/SearchContext.tsx   the search itself (the address, the fetch, the page)
"use client";

import React, { useContext, useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { FileSearch } from "lucide-react";
import { jsonFetcher } from "@/lib/fetcher";
import { SearchContext, createDefaultCriteria } from "@/context/SearchContext";
import { useLoading } from "@/context/LoadingContext";
import type { DepartmentDTO, IncidentTypeDTO } from "@/lib/types";
import { Badge, PageHeader } from "@/components/ui";
import { SearchFilters } from "@/components/search/SearchFilters";
import { ActiveFilterChips } from "@/components/search/ActiveFilterChips";
import { IncidentResults } from "@/components/search/IncidentResults";
import { ResultsViewSwitch } from "@/components/search/results/ResultsViewSwitch";
import { useResultView } from "@/components/search/results/useResultView";
import { ResultsSkeleton } from "@/components/search/ResultsSkeleton";
import { ResultsFooter } from "@/components/search/ResultsFooter";
import { BeforeSearch, NoResults, SearchFailed } from "@/components/search/SearchStates";
import { activeFilters, criteriaToSend, periodText, quickStarts, fieldsFor, type ActiveFilter, type QuickStart } from "@/lib/search-rules";

const fetcher = jsonFetcher;
const STATIC_LISTS = { revalidateOnFocus: false } as const;

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isSystemViewLocked = searchParams.get("category")?.toLowerCase() === "system";
  const { setIsLoading } = useLoading();
  const {
    criteria, appliedCriteria, hasSearched, page, incidentData, isLoading, error,
    handleSearch, handlePageChange, setCriteria, resetSearch, refreshSearch, user, pageSize, setPageSize,
  } = useContext(SearchContext);
  const role = user?.role;
  const [view, setView] = useResultView();

  const { data: typesData } = useSWR<IncidentTypeDTO[]>("/api/incident-types", fetcher, STATIC_LISTS);
  const { data: deptsData } = useSWR<DepartmentDTO[]>("/api/departments", fetcher, STATIC_LISTS);

  useEffect(() => { setIsLoading(isLoading); }, [isLoading, setIsLoading]);

  // a search that is asked for brings its results into view (on a small screen the form fills the window and the results would be out of sight)
  const resultsRef = useRef<HTMLElement>(null);
  // `auto`: made by a chip or by typing: the address is replaced (Back does not walk through every press) and the page does not jump
  const send = (c: typeof criteria, auto = false) => {
    handleSearch(criteriaToSend(c, role), { replace: auto });
    if (!auto) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };
  const onQuick = (q: QuickStart) => send(q.criteria);
  const onRemoveFilter = (f: ActiveFilter) => send(f.without);
  const onPageSize = (size: number) => {
    setPageSize(size);
    const params = new URLSearchParams(window.location.search);
    params.set("page", "1");
    params.set("limit", String(size));
    router.push(`/search?${params.toString()}`);
  };

  const filters = useMemo(() => activeFilters(appliedCriteria, role), [appliedCriteria, role]);
  const quick = useMemo(() => quickStarts(createDefaultCriteria(), role), [role]);
  const showsDates = fieldsFor(role).dates;

  const title = role === "sys_admin" && criteria.category?.toLowerCase() === "system" ? "Search & Archive (SYS)" : "Search & Archive";
  const incidents = incidentData?.incidents ?? [];
  const total = incidentData?.totalIncidents ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle="Find any incident, past or present, and open it for the full trail." />

      <SearchFilters
        role={role}
        criteria={criteria}
        onCriteriaChange={setCriteria}
        onApply={(c, auto) => send(c, auto)}
        onClear={() => resetSearch(true)}
        hasSearched={hasSearched}
        isLoading={isLoading}
        incidentTypes={typesData ?? []}
        departments={deptsData ?? []}
        isSystemViewLocked={isSystemViewLocked}
      />

      <section ref={resultsRef} aria-label="Search results" aria-busy={isLoading} className="glass min-h-[22rem] scroll-mt-28 rounded-3xl p-5 sm:p-6">
        {!hasSearched ? (
          <BeforeSearch quick={quick} onQuick={onQuick} />
        ) : (
          <>
            <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-cyan-500/15 text-cyan-700 ring-1 ring-cyan-500/35 dark:bg-cyan-400/20 dark:text-cyan-300 dark:ring-cyan-400/45">
                  <FileSearch className="size-5" />
                </span>
                <div>
                  <h2 className="font-heading text-lg font-bold leading-tight tracking-tight text-ink">Search Results</h2>
                  <p className="text-xs font-medium text-ink-soft">{showsDates ? periodText(appliedCriteria.dateRange) : "Your incidents"}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {!isLoading && !error && total > 0 && <Badge tone="primary">{total === 1 ? "1 incident" : `${total} incidents`}</Badge>}
                <ResultsViewSwitch value={view} onChange={setView} disabled={isLoading} />
              </div>
            </header>

            {filters.length > 0 && <div className="mb-5"><ActiveFilterChips filters={filters} onRemove={onRemoveFilter} disabled={isLoading} /></div>}

            {error ? (
              <SearchFailed onRetry={refreshSearch} />
            ) : isLoading ? (
              <ResultsSkeleton rows={Math.min(Math.max(pageSize, 4), 8)} />
            ) : incidents.length === 0 ? (
              <NoResults onClear={() => resetSearch(true)} />
            ) : (
              <>
                <IncidentResults rows={incidents} view={view} />
                <ResultsFooter
                  page={incidentData?.currentPage ?? page}
                  pageSize={pageSize}
                  shown={incidents.length}
                  total={total}
                  totalPages={incidentData?.totalPages ?? 0}
                  onPage={handlePageChange}
                  onPageSize={onPageSize}
                  disabled={isLoading}
                />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
