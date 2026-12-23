// lib/incident-warm.ts
// THE INCIDENT PAGE'S DATA, FETCHED AHEAD (my rule, 2026-12-22). Every link or row that opens an incident calls `warmIncident(id)` when the pointer comes to it, and again when it is pressed: the request starts then, and when the page opens its SWR hook (components/incident/useIncidentPage.ts)
// finds the answer on its way or already there, instead of starting to ask. The key and the fetcher are the page's own (incidentUrl, jsonFetcher), which is what lets SWR join the two.
import { preload } from "swr";
import { jsonFetcher } from "./fetcher";
import { intentProps, warmOnce } from "./warm-on-intent";

/** The address of one incident's data: the page and this module both use it. */
export const incidentUrl = (id: string): string => `/api/incidents/${id}`;

const AGAIN_AFTER_MS = 10_000;

export function warmIncident(id: string | null | undefined): void {
  const clean = String(id ?? "").trim();
  if (!clean) return;
  warmOnce(`incident:${clean}`, AGAIN_AFTER_MS, () => { void preload(incidentUrl(clean), jsonFetcher).catch(() => undefined); });
}

/** Props for a link or a row that opens this incident: `<Link {...incidentIntent(id)} …>`. */
export const incidentIntent = (id: string) => intentProps(() => warmIncident(id));
