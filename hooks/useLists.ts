"use client";

// hooks/useLists.ts
// THE TWO LISTS EVERY IMS SCREEN ASKS FOR, with one key, one fetcher and one cache rule (my rule, 2026-12-23): before this each screen wrote its own useSWR call for the same address. SWR keeps one copy per key, so a screen that asks after another one costs nothing.
// The words and addresses are in lib/list-options.ts; the server keeps the lists for 5 minutes (app/api/incident-types, app/api/departments).
import useSWR, { preload } from "swr";
import { DEPARTMENTS_URL, INCIDENT_TYPES_URL } from "@/lib/list-options";
import { jsonFetcher } from "@/lib/fetcher";
import type { DepartmentDTO, IncidentTypeDTO } from "@/lib/types";

/** `quiet`: do not ask again when the window is focused (the lists change rarely: the search page). `enabled: false`: do not ask at all (a screen that only needs the list for some people). */
interface ListAsk { enabled?: boolean; quiet?: boolean }
const config = (quiet?: boolean) => (quiet ? { revalidateOnFocus: false } : undefined);

export function useIncidentTypes({ enabled = true, quiet }: ListAsk = {}) {
  return useSWR<IncidentTypeDTO[]>(enabled ? INCIDENT_TYPES_URL : null, jsonFetcher, config(quiet));
}

export function useDepartments({ enabled = true, quiet }: ListAsk = {}) {
  return useSWR<DepartmentDTO[]>(enabled ? DEPARTMENTS_URL : null, jsonFetcher, config(quiet));
}

/** Ask for both lists now, so they are in the browser when the raise form opens. */
export function preloadLists(): void {
  preload(INCIDENT_TYPES_URL, jsonFetcher).catch(() => {});
  preload(DEPARTMENTS_URL, jsonFetcher).catch(() => {});
}
