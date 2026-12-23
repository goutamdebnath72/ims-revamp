// components/pax/paxCheckState.ts
// WHAT THE PAX CHECK PAGE HOLDS, and how a quiet second look is laid over what is on the screen. Pure (no React, no network), so it is tested on its own (lib/pax-live.test.ts).
import type { PaxAnomaly } from "@/lib/pax-anomalies";
import type { PaxRight } from "@/lib/paxRights";

/** The server's answer (GET /api/admin/pax-check). */
export type PaxAnswer = { available?: boolean; anomalies?: PaxAnomaly[]; intranetUrl?: string | null; right?: PaxRight };

export type PaxReady = { phase: "ready"; anomalies: PaxAnomaly[]; intranetUrl: string | null; right: PaxRight; /** keys (paxKey) of the cards that are going away right now */ leaving: string[] };
export type PaxCheckState = { phase: "loading" } | { phase: "error" } | { phase: "unreadable" } | PaxReady;

/** How long a card takes to fade and fold (the same time is in PaxAnomalyList's classes). */
export const LEAVE_MS = 350;

/** What makes a card the same card between two looks. */
export const paxKey = (a: PaxAnomaly): string => `${a.departmentCode}|${a.location}|${a.paxNo}`;

/** The state an answer makes: the page, or "cannot be read yet". */
export function stateOf(data: PaxAnswer): PaxReady | { phase: "unreadable" } {
  if (data.available === false) return { phase: "unreadable" };
  return { phase: "ready", anomalies: data.anomalies ?? [], intranetUrl: data.intranetUrl ?? null, right: data.right ?? "unknown", leaving: [] };
}

/** The cards on the screen after a quiet look: the cards that stay keep their place (and take the newest facts), the cards that are gone are marked `leaving`, new cards come at the end. `gone` are the keys to remove for good after LEAVE_MS. */
export function mergeQuietly(prev: PaxReady, data: PaxAnswer): { next: PaxReady; gone: string[] } {
  const fresh = data.anomalies ?? [];
  const freshByKey = new Map(fresh.map((a) => [paxKey(a), a]));
  const shownKeys = new Set(prev.anomalies.map(paxKey));
  const stillLeaving = prev.leaving.filter((k) => !freshByKey.has(k));
  const gone = prev.anomalies.map(paxKey).filter((k) => !freshByKey.has(k) && !stillLeaving.includes(k));
  const anomalies = [...prev.anomalies.map((a) => freshByKey.get(paxKey(a)) ?? a), ...fresh.filter((a) => !shownKeys.has(paxKey(a)))];
  return { next: { phase: "ready", anomalies, intranetUrl: data.intranetUrl ?? prev.intranetUrl, right: data.right ?? prev.right, leaving: [...stillLeaving, ...gone] }, gone };
}

/** The same state with these cards removed for good (after they have faded). */
export function withoutGone(state: PaxCheckState, gone: readonly string[]): PaxCheckState {
  return state.phase === "ready" ? { ...state, anomalies: state.anomalies.filter((a) => !gone.includes(paxKey(a))), leaving: state.leaving.filter((k) => !gone.includes(k)) } : state;
}

/** How many cards wait (the ones going away are not counted). */
export const waitingCount = (state: PaxCheckState): number => (state.phase === "ready" ? state.anomalies.length - state.leaving.length : 0);
