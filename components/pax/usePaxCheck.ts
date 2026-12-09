"use client";

// components/pax/usePaxCheck.ts
// Asks the server (GET /api/admin/pax-check) for the places where the PAX numbers people typed disagree with the master directory. `reload` asks again.
import * as React from "react";
import type { PaxAnomaly } from "@/lib/pax-anomalies";

export type PaxCheckState =
  | { phase: "loading" }
  | { phase: "error" }
  | { phase: "unreadable" }
  | { phase: "ready"; anomalies: PaxAnomaly[]; intranetUrl: string | null };

export function usePaxCheck(): { state: PaxCheckState; reload: () => void } {
  const [state, setState] = React.useState<PaxCheckState>({ phase: "loading" });
  const [round, setRound] = React.useState(0);
  React.useEffect(() => {
    let cancelled = false;
    setState({ phase: "loading" });
    fetch("/api/admin/pax-check", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { available?: boolean; anomalies?: PaxAnomaly[]; intranetUrl?: string | null }) => {
        if (cancelled) return;
        if (data.available === false) setState({ phase: "unreadable" });
        else setState({ phase: "ready", anomalies: data.anomalies ?? [], intranetUrl: data.intranetUrl ?? null });
      })
      .catch(() => { if (!cancelled) setState({ phase: "error" }); });
    return () => { cancelled = true; };
  }, [round]);
  return { state, reload: React.useCallback(() => setRound((n) => n + 1), []) };
}
