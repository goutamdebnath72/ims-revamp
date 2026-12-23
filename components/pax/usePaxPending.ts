"use client";

// components/pax/usePaxPending.ts
// HOW MANY CARDS WAIT in the PAX directory check, for the number on the sidebar item (my rule, 2026-12-22: IMS is watched all day, so a new PAX number must be seen without opening the page). Asked once when the admin's screen opens and again every few minutes;
// the server keeps one answer for a minute (lib/paxAnomalyRepo.ts checkPaxCached). When cards wait, the page's own answer is fetched ahead too (components/pax/paxCheckStore.ts). It is asked again at once, and fresh, when the intranet says it saved (components/pax/paxLive.ts), and it takes the number from the PAX page whenever that page has looked.
// Zero, and silence, when the question fails: a number that is not known is not shown. This hook sits where the sidebar is (always mounted for an admin), so it is also the one place that reads the intranet's message.
import * as React from "react";
import { onPaxChanged, onPaxCount, useIntranetSignal } from "./paxLive";
import { warmPaxCheck } from "./paxCheckStore";

const EVERY_MS = 5 * 60_000;

export function usePaxPending(enabled: boolean): number {
  const [count, setCount] = React.useState(0);
  const [origin, setOrigin] = React.useState<string | null>(null);
  useIntranetSignal(origin);
  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const ask = (fresh: boolean) =>
      fetch(`/api/admin/pax-check?count=1${fresh ? "&fresh=1" : ""}`, { credentials: "same-origin", cache: "no-store" })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then((d: { count?: number; intranetUrl?: string | null }) => {
          if (cancelled) return;
          const n = Number(d.count) || 0;
          setCount(n);
          setOrigin(d.intranetUrl ?? null);
          if (n > 0) warmPaxCheck(); // cards wait: the page's own answer is fetched now, so it opens with the cards in it
        })
        .catch(() => { if (!cancelled) setCount(0); });
    void ask(false);
    const timer = window.setInterval(() => void ask(false), EVERY_MS);
    const stopChanged = onPaxChanged(() => void ask(true));
    const stopCount = onPaxCount((n) => { if (!cancelled) setCount(n); });
    return () => { cancelled = true; window.clearInterval(timer); stopChanged(); stopCount(); };
  }, [enabled]);
  return count;
}
