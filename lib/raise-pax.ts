// lib/raise-pax.ts
//
// THE SECOND SOURCE OF PAX NUMBERS: WHAT PEOPLE HAVE USED, WITHOUT BELIEVING A SINGLE TYPING. (The first source is the master directory the HOD of C&IT keeps: dsp-shared/paxMatch, lib/paxDirectoryRepo.ts; mergePax puts the two together.) A department PAX (five digits, starting with 4) is not a person's number: several people sit at one location and share the same few desk phones. So every incident raised with a PAX leaves one SIGHTING in
// ims.location_pax: "this department, this location, this PAX, seen on this day" (sql/postgres/08_location_pax.sql). Never a ticket number.
//   - The table is only ever ADDED to. Rows are never changed or deleted, and the database sign-in is given no right to (that is the lock).
//   - Many PAX numbers may belong to one location. A PAX seen again on the same day is the same sighting, so one careless person typing a wrong number twice in a day counts once.
//   - TYPOS: many people type a PAX carelessly. So a number is OFFERED only after it has been seen on at least PAX_CONFIRM_DAYS different days at that location. A one-off typing (42064 for 42046) never reaches that, and the number that people really use at the place wins by being seen again and again.
//   - Offered numbers come most-seen first. One is filled into the Contact Number box; several are listed behind a chevron (never a guess between them).
//   - Only a non-executive's PAX is recorded or offered: an executive gives a CUG, a personal number with no place here.
// Pure, so tests can pin it; the database side is lib/locationPaxRepo.ts.
import { DEPT_PAX_REGEX } from "./raise-rules";
import { cleanPlace, placeKey } from "./raise-location";

import { PAX_CONFIRM_DAYS } from "dsp-shared/paxReported";

/** A PAX is offered once it has been seen on this many different days at the location (one rule for every app: dsp-shared/paxReported). */
export { PAX_CONFIRM_DAYS };

/** One sighting, as stored: the day is Indian time, as text (2026-12-08), so it needs no time zone handling anywhere. */
export interface PaxSighting {
  departmentCode: number;
  locationKey: string;
  location: string;
  paxNo: string;
  seenOn: string;
}

/** How many different days a PAX has been seen at a location. */
export interface PaxCount {
  paxNo: string;
  days: number;
}

/** The sighting to record for an incident that was raised, or null when there is nothing to record: the number is not a department PAX (a CUG, or not even the right shape), or the location or the department is missing. `today` is the Indian date, as text. */
export function paxSighting(contactNumber: unknown, location: unknown, departmentCode: number | null | undefined, today: string): PaxSighting | null {
  const paxNo = String(contactNumber ?? "").trim();
  const place = cleanPlace(location);
  if (!DEPT_PAX_REGEX.test(paxNo) || !place || departmentCode === null || departmentCode === undefined) return null;
  return { departmentCode, locationKey: placeKey(place), location: place, paxNo, seenOn: today };
}

/** The PAX numbers to offer at a location: only those seen on enough different days, the most-seen first (equal: by number). */
export function paxToOffer(counts: readonly PaxCount[]): string[] {
  return counts
    .filter((c) => c.days >= PAX_CONFIRM_DAYS)
    .sort((a, b) => b.days - a.days || a.paxNo.localeCompare(b.paxNo))
    .map((c) => c.paxNo);
}

/** What the Contact Number box does with them: one is filled in; several are offered as a list (the chevron); none, nothing. An executive is never offered a PAX. */
export function paxSuggestion(isExecutive: boolean, pax: readonly string[]): { fill: string; choices: string[] } {
  if (isExecutive) return { fill: "", choices: [] };
  return pax.length === 1 ? { fill: pax[0], choices: [] } : { fill: "", choices: [...pax] };
}

/** The numbers to offer: the master directory's first (an admin keeps it, so it is trusted at once), then the ones people have used there, each number once. */
export function mergePax(master: readonly string[], seen: readonly string[]): string[] {
  return Array.from(new Set([...master, ...seen]));
}
