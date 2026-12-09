// lib/pax-anomalies.ts
//
// WHAT THE ADMIN IS SHOWN WHEN WHAT PEOPLE TYPE IN THE RAISE FORM DOES NOT AGREE WITH THE MASTER PAX DIRECTORY. Every incident leaves a sighting of "this department, this place, this PAX" (ims.location_pax); the master directory is kept by the HOD of C&IT and the people the HOD
// delegates, in the intranet's PAX panel. IMS never writes to the master (its audit, lock and clash rules live in that one panel); it only REPORTS the differences, and the person with the privilege corrects the directory there.
//   new-place          the directory has no line for this department at this place                       -> add the place, or the people mistyped
//   different-number   the directory has other numbers for this place, and this one is not among them   -> a second number, a wrong entry in the directory, or a typing slip
//   number-elsewhere   this number is in the directory, but for another department or place              -> a typing slip, or the number was moved
// Pure (the matching of a typed place with the directory is dsp-shared/paxMatch, the same rule the Contact Number box uses); the reading is lib/paxAnomalyRepo.ts.
import { DateTime } from "luxon";
import { paxForPlace, type PaxDirectoryRow } from "dsp-shared/paxMatch";

export type PaxAnomalyKind = "new-place" | "different-number" | "number-elsewhere";

/** One PAX at one place of one department, over all days: how many different days it was seen and the last one (text, Indian date). */
export interface PaxSightingTotal {
  departmentCode: number;
  location: string;
  paxNo: string;
  days: number;
  lastSeen: string;
}

export interface PaxAnomaly extends PaxSightingTotal {
  kind: PaxAnomalyKind;
  departmentName: string;
  /** different-number: the numbers the directory does have for this place. */
  directoryNumbers: string[];
  /** number-elsewhere: where the directory lists this number ("Stores · Main Gate"). */
  listedFor: string;
}

const placeText = (r: PaxDirectoryRow) => [r.deptName, r.location].filter(Boolean).join(" · ");

/** The sightings the directory does not agree with, the most-used first (a number used on many days matters more than a one-off slip), then the latest. */
export function findPaxAnomalies(totals: readonly PaxSightingTotal[], directory: readonly PaxDirectoryRow[], departmentNames: ReadonlyMap<number, string>): PaxAnomaly[] {
  const out: PaxAnomaly[] = [];
  for (const t of totals) {
    const departmentName = departmentNames.get(t.departmentCode) ?? "";
    const here = paxForPlace(directory, departmentName, t.location);
    if (here.includes(t.paxNo)) continue;
    const elsewhere = directory.find((r) => r.number === t.paxNo);
    const kind: PaxAnomalyKind = elsewhere ? "number-elsewhere" : here.length > 0 ? "different-number" : "new-place";
    out.push({ ...t, kind, departmentName, directoryNumbers: kind === "different-number" ? here : [], listedFor: elsewhere ? placeText(elsewhere) : "" });
  }
  return out.sort((a, b) => b.days - a.days || b.lastSeen.localeCompare(a.lastSeen) || a.location.localeCompare(b.location) || a.paxNo.localeCompare(b.paxNo));
}

/** The words the admin reads for each kind: a short title, the tone of its badge, and one plain sentence. */
export const ANOMALY_KINDS: Record<PaxAnomalyKind, { title: string; tone: "warning" | "info" | "danger"; explain: (a: PaxAnomaly) => string }> = {
  "new-place": {
    title: "Not in the directory",
    tone: "warning",
    explain: (a) => `The directory has no line for ${a.departmentName || "this department"} at this place. If ${a.paxNo} is right, add the place; if not, it was mistyped.`,
  },
  "different-number": {
    title: "Differs from the directory",
    tone: "info",
    explain: (a) => `The directory lists ${a.directoryNumbers.join(", ")} for this place, but people used ${a.paxNo}. It may be a second number, a wrong line in the directory, or a typing slip.`,
  },
  "number-elsewhere": {
    title: "Listed for another place",
    tone: "danger",
    explain: (a) => `${a.paxNo} is in the directory for ${a.listedFor}, but people used it here. It may be a typing slip, or the number has moved.`,
  },
};

/** "2026-12-08" -> "08 Dec 2026". */
export const showDay = (isoDay: string): string => {
  const d = DateTime.fromISO(isoDay);
  return d.isValid ? d.toFormat("dd LLL yyyy") : isoDay;
};
