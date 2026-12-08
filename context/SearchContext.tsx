"use client";

import { jsonFetcher } from "@/lib/fetcher";
import React, {
  createContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import useSWR, { mutate } from "swr";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { DateTime } from "luxon";
import { joinPriorities } from "@/lib/priority-filter";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import type { IncidentListResponse, SessionUserLike } from "@/lib/types";

export interface SearchCriteria {
  incidentId: string;
  requestor: string;
  status: string;
  priority: string;
  incidentType: string;
  category: string;
  shift: string;
  department: string;
  dateRange: { start: DateTime | null; end: DateTime | null };
}

export interface SearchContextValue {
  /** What the form holds right now (changes with every keystroke). */
  criteria: SearchCriteria;
  setCriteria: React.Dispatch<React.SetStateAction<SearchCriteria>>;
  /** What the last search was really made with (read from the address), so that the results are described by it, not by a form that has been edited since. */
  appliedCriteria: SearchCriteria;
  hasSearched: boolean;
  page: number;
  incidentData: IncidentListResponse | undefined;
  isLoading: boolean;
  error: unknown;
  user: SessionUserLike | undefined;
  /** `replace`: change the address without adding a history step (a search made by a filter chip or by typing, so that Back does not walk through every keystroke). */
  handleSearch: (newCriteria: SearchCriteria, options?: { replace?: boolean }) => void;
  handlePageChange: (newPage: number) => void;
  resetSearch: (navigate?: boolean) => void;
  pageSize: number;
  setPageSize: React.Dispatch<React.SetStateAction<number>>;
  refreshSearch: () => void;
}

// ✅ Standardized to lowercase for the canonical state
export const createDefaultCriteria = (): SearchCriteria => ({
  incidentId: "",
  requestor: "",
  status: "any",
  priority: "any",
  incidentType: "any",
  category: "any",
  shift: "any",
  department: "any",
  dateRange: { start: null, end: null },
});

export const SearchContext = createContext<SearchContextValue>({
  criteria: createDefaultCriteria(),
  setCriteria: () => {},
  appliedCriteria: createDefaultCriteria(),
  hasSearched: false,
  page: 1,
  incidentData: undefined,
  isLoading: false,
  error: undefined,
  user: undefined,
  handleSearch: () => {},
  handlePageChange: () => {},
  resetSearch: () => {},
  pageSize: DEFAULT_PAGE_SIZE,
  setPageSize: () => {},
  refreshSearch: () => {},
});

const fetcher = jsonFetcher;

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user;

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [criteria, setCriteria] = useState<SearchCriteria>(createDefaultCriteria);
  const [appliedCriteria, setAppliedCriteria] = useState<SearchCriteria>(createDefaultCriteria);
  const [hasSearched, setHasSearched] = useState(false);
  const lastSWRKeyRef = useRef<string | null>(null);

  const apiParams = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", params.get("limit") || pageSize.toString());
    return params.toString();
  }, [searchParams, pageSize]);

  const swrKey = hasSearched ? `/api/incidents?${apiParams}` : null;
  const { data, error, isLoading } = useSWR<IncidentListResponse>(swrKey, fetcher, {
    refreshInterval:
      hasSearched && (user?.role === "admin" || user?.role === "sys_admin")
        ? 15000
        : 0,
    revalidateOnFocus:
      hasSearched && !(user?.role === "admin" || user?.role === "sys_admin"),
  });

  useEffect(() => {
    if (swrKey) {
      lastSWRKeyRef.current = swrKey;
    }
  }, [swrKey]);

  const handleSearch = useCallback(
    (newCriteria: SearchCriteria, options?: { replace?: boolean }) => {
      const params = new URLSearchParams();
      params.append("page", "1");
      params.append("limit", pageSize.toString());

      (Object.entries(newCriteria) as Array<[keyof SearchCriteria, unknown]>).forEach(([key, value]) => {
        if (key === "dateRange") {
          const dr = value as SearchCriteria["dateRange"];
          if (dr.start) {
            const iso = dr.start.toISO();
            if (iso) params.append("startDate", iso);
          }
          if (dr.end) {
            const iso = dr.end.endOf("day").toISO(); // the picker gives midnight; the end date must include its whole day
            if (iso) params.append("endDate", iso);
          }
        } else if (typeof value === "string" && value && value.toLowerCase() !== "any") {
          params.append(key, value);
        }
      });
      if (options?.replace) router.replace(`/search?${params.toString()}`);
      else router.push(`/search?${params.toString()}`);
    },
    [pageSize, router]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", newPage.toString());
      router.push(`/search?${params.toString()}`);
    },
    [searchParams, router]
  );

  // navigate: false when the address already is a plain /search (the effect below): pushing the same address again made the page ask for itself over and over on Next.js 16.
  const resetSearch = useCallback(
    (navigate = true) => {
      setHasSearched(false);
      setCriteria(createDefaultCriteria());
      setAppliedCriteria(createDefaultCriteria());
      setPage(1);
      if (navigate) router.push("/search", { scroll: false });
      if (lastSWRKeyRef.current) {
        mutate(lastSWRKeyRef.current, undefined, { revalidate: false });
      }
    },
    [router]
  );

  // ✅ ADDED THIS REFRESH FUNCTION
  const refreshSearch = useCallback(() => {
    if (lastSWRKeyRef.current) {
      // Manually trigger a revalidation (fetch) of the current data
      mutate(lastSWRKeyRef.current);
    }
  }, []);

  useEffect(() => {
    if (pathname === "/search") {
      const urlParams = Object.fromEntries(searchParams.entries());

      if (Object.keys(urlParams).length > 0) {
        const startDt = urlParams.startDate ? DateTime.fromISO(urlParams.startDate) : null;
        const endDt = urlParams.endDate ? DateTime.fromISO(urlParams.endDate) : null;
        // ✅ All incoming values are normalized to lowercase for state consistency
        const newCriteria: SearchCriteria = {
          ...createDefaultCriteria(),
          incidentId: urlParams.incidentId || "",
          requestor: urlParams.requestor || "",
          status: urlParams.status?.toLowerCase() || "any",
          priority: joinPriorities(urlParams.priority?.split(",") ?? []),
          incidentType: urlParams.incidentType?.toLowerCase() || "any",
          category: urlParams.category?.toLowerCase() || "any",
          shift: urlParams.shift?.toLowerCase() || "any",
          department: urlParams.department || "any", // Department names have their own casing
          dateRange: {
            start: startDt && startDt.isValid ? startDt : null,
            end: endDt && endDt.isValid ? endDt : null,
          },
        };
        setCriteria(newCriteria);
        setAppliedCriteria(newCriteria);
        setPage(urlParams.page ? parseInt(urlParams.page, 10) : 1);
        setPageSize(
          urlParams.limit ? parseInt(urlParams.limit, 10) : DEFAULT_PAGE_SIZE
        );
        setHasSearched(true);
      } else {
        resetSearch(false);
      }
    }
  }, [pathname, searchParams, resetSearch, user]);

  const value = useMemo(
    () => ({
      criteria,
      setCriteria,
      appliedCriteria,
      hasSearched,
      page,
      incidentData: data,
      isLoading,
      error,
      user,
      handleSearch,
      handlePageChange,
      resetSearch,
      pageSize,
      setPageSize,
      refreshSearch,
    }),
    [
      criteria,
      appliedCriteria,
      hasSearched,
      page,
      data,
      isLoading,
      error,
      user,
      handleSearch,
      handlePageChange,
      resetSearch,
      pageSize,
      refreshSearch,
    ]
  );

  return (
    <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
  );
}
