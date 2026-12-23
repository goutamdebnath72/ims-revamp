"use client";

// components/pax/usePaxCheck.ts
// The PAX check page's data (GET /api/admin/pax-check). It starts from the last answer when there is one (components/pax/paxCheckStore.ts) and looks again QUIETLY (no loading look, nothing jumps): at once on opening, when the intranet says it saved
// (components/pax/paxLive.ts), when this tab is looked at again, and every half minute. `reload` asks again with the loading look. A card whose number is now in the directory is not cut away: it fades and folds for a moment (`leaving`), then goes.
import * as React from "react";
import { announcePaxCount, onPaxChanged } from "./paxLive";
import { LEAVE_MS, mergeQuietly, stateOf, waitingCount, withoutGone, type PaxCheckState } from "./paxCheckState";
import { askPaxCheck, rememberPax, rememberedPax } from "./paxCheckStore";

export type { PaxCheckState } from "./paxCheckState";
const QUIET_EVERY_MS = 30_000;

export function usePaxCheck(): { state: PaxCheckState; reload: () => void } {
  const [state, setState] = React.useState<PaxCheckState>(() => rememberedPax() ?? { phase: "loading" });
  const [round, setRound] = React.useState(0);
  const first = React.useRef(true);
  const latest = React.useRef(state); // what is on the screen now, for the quiet looks (they run outside a render)
  React.useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    // the first time, a page that has an answer from before only looks again quietly; `reload` always shows the loading look
    const quietStart = first.current && rememberedPax() !== null;
    first.current = false;

    const show = (next: PaxCheckState) => { latest.current = next; setState(next); rememberPax(next); if (next.phase === "ready") announcePaxCount(waitingCount(next)); };

    if (!quietStart) {
      show({ phase: "loading" });
      askPaxCheck().then((data) => { if (!cancelled) show(stateOf(data)); }, () => { if (!cancelled) show({ phase: "error" }); });
    }

    let looking = false;
    let again = false; // a look was asked for while another was still on its way: the answer on its way may be older than the change, so one more look follows
    const lookQuietly = (force?: boolean) => {
      if (force !== true && document.visibilityState !== "visible") return;
      if (looking) { again = true; return; }
      looking = true;
      askPaxCheck()
        .then((data) => {
          if (cancelled || data.available === false) return; // a failed quiet look changes nothing on the screen
          const answered = stateOf(data);
          const prev = latest.current;
          if (answered.phase !== "ready") return;
          if (prev.phase !== "ready") return show(answered);
          const { next, gone } = mergeQuietly(prev, data);
          show(next);
          if (gone.length > 0) timers.push(window.setTimeout(() => { if (!cancelled) show(withoutGone(latest.current, gone)); }, LEAVE_MS));
        })
        .catch(() => undefined)
        .finally(() => { looking = false; if (again && !cancelled) { again = false; lookQuietly(); } });
    };
    if (quietStart) lookQuietly(true);
    const onSignal = () => lookQuietly();
    const stopChanged = onPaxChanged(onSignal);
    const every = window.setInterval(onSignal, QUIET_EVERY_MS);
    document.addEventListener("visibilitychange", onSignal);
    window.addEventListener("focus", onSignal);
    return () => {
      cancelled = true;
      stopChanged();
      window.clearInterval(every);
      timers.forEach((t) => window.clearTimeout(t));
      document.removeEventListener("visibilitychange", onSignal);
      window.removeEventListener("focus", onSignal);
    };
  }, [round]);
  return { state, reload: React.useCallback(() => setRound((n) => n + 1), []) };
}
