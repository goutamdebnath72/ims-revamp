"use client";

// components/raise/usePaxForLocation.ts
//
// The PAX numbers the PAX directory holds (lib/raise-pax.ts) for the department of the person the incident is about, at the location now typed in the form (GET /api/location-pax). Asked again, after a short pause, whenever the location or that person changes.
// `ticket`: "" is the signed-in person; a ticket number is the affected person; null means nobody is known yet. [] while nothing is asked or answered, and [] if the answer cannot be had: the Contact Number box then works exactly as before.
import * as React from "react";

const PAUSE_MS = 300;

export function usePaxForLocation(ticket: string | null, location: string, enabled: boolean): string[] {
  const [pax, setPax] = React.useState<string[]>([]);
  const place = location.trim();
  React.useEffect(() => {
    setPax([]);
    if (!enabled || ticket === null || !place) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const query = new URLSearchParams({ location: place });
      if (ticket) query.set("ticket", ticket);
      fetch(`/api/location-pax?${query}`, { credentials: "same-origin" })
        .then((res) => (res.ok ? res.json() : { pax: [] }))
        .then((data: { pax?: unknown }) => {
          if (!cancelled && Array.isArray(data.pax)) setPax(data.pax.filter((p): p is string => typeof p === "string"));
        })
        .catch(() => {});
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ticket, place, enabled]);
  return pax;
}
