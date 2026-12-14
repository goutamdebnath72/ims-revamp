// components/incident/PersonName.tsx
//
// A PERSON'S NAME WITH THE DESIGNATION THE DATABASE HAS TODAY, in a lighter type after it: "RAKESH OJHA, GM". Officers want to see their designation wherever their name is written (the owner, 2026-12-13).
// The designation arrives with the data (lib/live-designation.ts, read on every ask, never written in the code); dsp-shared/designation (src/designation.ts) decides how it is shown: a pay grade ("S-11"), "N/A" or nothing shows nothing, so ordinary employees are written as before.

import { officerDesignation } from "dsp-shared/designation";

export function PersonName({ name, designation }: { name: string | null | undefined; designation?: string | null }) {
  const d = officerDesignation(designation);
  return (
    <>
      {name}
      {name && d ? <span className="font-medium text-ink-soft">, {d}</span> : null}
    </>
  );
}
