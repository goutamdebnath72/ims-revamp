"use client";

// components/raise/connectivity/useMrsPax.ts
//
// The PAX numbers of the MRS department (GET /api/mrs-pax, from the PAX directory), asked once when `enabled` first becomes true. [] while it is not asked or answered, and [] if the answer cannot be had: the advice then names MRS without a number.
import * as React from "react";

export function useMrsPax(enabled: boolean): string[] {
  const [pax, setPax] = React.useState<string[]>([]);
  const asked = React.useRef(false);
  React.useEffect(() => {
    if (!enabled || asked.current) return;
    asked.current = true;
    fetch("/api/mrs-pax", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { pax: [] }))
      .then((data: { pax?: unknown }) => {
        if (Array.isArray(data.pax)) setPax(data.pax.filter((p): p is string => typeof p === "string"));
      })
      .catch(() => {});
  }, [enabled]);
  return pax;
}
