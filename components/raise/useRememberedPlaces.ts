"use client";

// components/raise/useRememberedPlaces.ts
//
// The places used in earlier incidents by the person the incident is about (GET /api/location-memory), asked again whenever that person changes.
// `ticket`: "" is the signed-in person; a ticket number is the affected person (raised on their behalf); null means nobody is known yet, so nothing is asked and nothing is offered.
// [] until the places arrive, and [] if they cannot be had: the Location box then works exactly as before.
import * as React from "react";

export function useRememberedPlaces(ticket: string | null): string[] {
  const [places, setPlaces] = React.useState<string[]>([]);
  React.useEffect(() => {
    setPlaces([]);
    if (ticket === null) return;
    let cancelled = false;
    fetch(`/api/location-memory${ticket ? `?ticket=${encodeURIComponent(ticket)}` : ""}`, { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { places: [] }))
      .then((data: { places?: unknown }) => {
        if (!cancelled && Array.isArray(data.places)) setPlaces(data.places.filter((p): p is string => typeof p === "string"));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ticket]);
  return places;
}
