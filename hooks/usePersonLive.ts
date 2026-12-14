"use client";

// hooks/usePersonLive.ts
//
// ONE PERSON, BY TICKET NUMBER, AS THE DATABASE HAS THEM TODAY: name, designation, department (/api/people/<ticket>). For the few places that name a fixed person: the designation is never in the code (dsp-shared/designation (src/designation.ts)). `person` is null while the answer is on its way or if it cannot be had: the screen then writes the fixed name it already has, without a designation.
import * as React from "react";

export interface LivePerson {
  name: string;
  designation: string | null;
  department: string | null;
}

export function usePersonLive(ticketNo: string | null | undefined): LivePerson | null {
  const [person, setPerson] = React.useState<LivePerson | null>(null);
  React.useEffect(() => {
    if (!ticketNo) return;
    let cancelled = false;
    fetch(`/api/people/${encodeURIComponent(ticketNo)}`)
      .then((res) => (res.ok ? (res.json() as Promise<LivePerson>) : null))
      .then((p) => {
        if (!cancelled) setPerson(p);
      })
      .catch(() => {
        if (!cancelled) setPerson(null);
      });
    return () => {
      cancelled = true;
    };
  }, [ticketNo]);
  return person;
}
