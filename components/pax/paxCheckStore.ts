// components/pax/paxCheckStore.ts
// THE LAST ANSWER OF THE PAX CHECK, KEPT IN THIS TAB (my rule, 2026-12-22: the page took a moment to open because it started to ask only when it appeared). Now:
//   - the page opens at once from the last answer and looks again quietly, so it is never blank and never old for more than a moment;
//   - the answer is fetched ahead: when the pointer or a finger comes to the sidebar item (components/AppLayout.tsx) and when the sidebar's count says cards are waiting (usePaxPending);
//   - two askers at the same time share one request.
// One module, so the page, the hook and the sidebar all read and fill the same place.
import { stateOf, type PaxAnswer, type PaxCheckState, type PaxReady } from "./paxCheckState";

let remembered: PaxReady | null = null;
let inFlight: Promise<PaxAnswer> | null = null;
let warmedAt = 0;
/** A warm-up is not repeated within this time (a pointer going back and forth over the item must not ask again and again). */
const WARM_EVERY_MS = 20_000;

/** The server's answer; one request at a time, the others wait for the same one. */
export function askPaxCheck(): Promise<PaxAnswer> {
  if (!inFlight) {
    inFlight = fetch("/api/admin/pax-check", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<PaxAnswer>) : Promise.reject(new Error(String(res.status)))))
      .finally(() => { inFlight = null; });
  }
  return inFlight;
}

/** The page may show this at once. */
export const rememberedPax = (): PaxReady | null => remembered;

/** Keeps a ready state for the next opening (anything else is not kept). */
export function rememberPax(state: PaxCheckState): void {
  if (state.phase === "ready") remembered = { ...state, leaving: [] };
}

/** Fetches the answer ahead, quietly; a failure is ignored (the page asks for itself when it opens). */
export function warmPaxCheck(): void {
  const now = Date.now();
  if (inFlight || now - warmedAt < WARM_EVERY_MS) return;
  warmedAt = now;
  askPaxCheck().then((data) => { const s = stateOf(data); if (s.phase === "ready") remembered = s; }, () => undefined);
}
