"use client";

// components/raise/connectivity/useMrsPax.ts
//
// The PAX numbers of a department from the PAX directory, asked once when `enabled` first becomes true: the MRS department (GET /api/mrs-pax, for a power cut) and the ETL department (GET /api/etl-pax, for a PC that does not start).
// [] while it is not asked or answered, and [] if the answer cannot be had: the advice then names the department without a number.
import * as React from "react";

function usePaxFrom(url: string, enabled: boolean): string[] {
  const [pax, setPax] = React.useState<string[]>([]);
  const asked = React.useRef(false);
  React.useEffect(() => {
    if (!enabled || asked.current) return;
    asked.current = true;
    fetch(url, { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { pax: [] }))
      .then((data: { pax?: unknown }) => {
        if (Array.isArray(data.pax)) setPax(data.pax.filter((p): p is string => typeof p === "string"));
      })
      .catch(() => {});
  }, [url, enabled]);
  return pax;
}

export const useMrsPax = (enabled: boolean): string[] => usePaxFrom("/api/mrs-pax", enabled);
export const useEtlPax = (enabled: boolean): string[] => usePaxFrom("/api/etl-pax", enabled);
