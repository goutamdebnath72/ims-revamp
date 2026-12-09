// lib/raise-location.ts
//
// THE LOCATION BOX OF THE RAISE FORM REMEMBERS WHERE A PERSON WORKS. Every incident a person raises leaves its location behind (table ims.location_memory, one row per person and place; sql/postgres/07_location_memory.sql), tagged with the department they were in at that moment.
// Places are always in CAPITAL LETTERS: typed, filled in, stored.
//   - First time: nothing is remembered, the box is empty and the person types.
//   - A non-executive is bound to one small place, so exactly ONE is kept: the box opens with it, editable. Raise an incident from a different place and the old one is replaced by the new.
//   - An executive's area may cover several places, so the new place is kept ALONGSIDE the old ones (up to EXECUTIVE_PLACES_KEPT). The box opens with the latest; once there is more than one, a chevron in the box lists them all to pick from.
//   - A person who has moved to another department starts empty: places remembered under the old department are never offered, and are erased the next time they raise an incident.
// Typing stays free in every case. All of it is pure, so tests can pin it; the database side is lib/locationMemoryRepo.ts.

/** An executive may keep this many places (the oldest go first); everybody else keeps one. */
export const EXECUTIVE_PLACES_KEPT = 10;
export const PLACE_MAX = 255;

/** A remembered place as stored. */
export interface PlaceRow {
  placeKey: string;
  place: string;
  departmentCode: number;
  usedAt: Date;
}

/** The place as it is shown and stored: IN CAPITAL LETTERS (the Location box always shows capitals, so the incident and the memory hold exactly what the person saw), no stray spaces, no double spaces, within the column. */
export function cleanPlace(text: unknown): string {
  return String(text ?? "").replace(/\s+/g, " ").trim().toUpperCase().slice(0, PLACE_MAX);
}

/** "SMS-II Control Room" and "sms-ii  control room" are the same place. */
export function placeKey(text: unknown): string {
  return cleanPlace(text).toLowerCase();
}

/** The places to offer a person now: only those remembered under their CURRENT department, newest first, each once. */
export function placesFor(rows: readonly PlaceRow[], departmentCode: number | null | undefined): string[] {
  if (departmentCode === null || departmentCode === undefined) return [];
  const seen = new Set<string>();
  return [...rows]
    .filter((r) => r.departmentCode === departmentCode)
    .sort((a, b) => b.usedAt.getTime() - a.usedAt.getTime())
    .filter((r) => !seen.has(r.placeKey) && seen.add(r.placeKey))
    .map((r) => r.place.toUpperCase()); // places stored before capitals became the rule are shown in capitals too
}

/** What the box does with those places: it opens with the newest one; an executive with more than one also gets them as a list to choose from (the chevron). */
export function suggestionFor(isExecutive: boolean, places: readonly string[]): { fill: string; choices: string[] } {
  const caps = places.map((p) => p.toUpperCase()); // capitals whatever the source sent
  return { fill: caps[0] ?? "", choices: isExecutive && caps.length > 1 ? caps : [] };
}

export interface SavePlan {
  /** the row to write (new, or the same place used again) */
  write: PlaceRow;
  /** the keys of the rows to erase: places of another department; for a non-executive every other place; for an executive the oldest beyond EXECUTIVE_PLACES_KEPT */
  erase: string[];
}

/** What to do with a person's rows after they raised an incident at `location` while in `departmentCode`. Null when there is nothing to remember. */
export function planRemember(existing: readonly PlaceRow[], location: unknown, departmentCode: number | null | undefined, now: Date, isExecutive: boolean): SavePlan | null {
  const place = cleanPlace(location);
  if (!place || departmentCode === null || departmentCode === undefined) return null;
  const key = placeKey(place);
  const write: PlaceRow = { placeKey: key, place, departmentCode, usedAt: now };
  const erase = existing.filter((r) => r.departmentCode !== departmentCode).map((r) => r.placeKey);
  const others = existing.filter((r) => r.departmentCode === departmentCode && r.placeKey !== key).sort((a, b) => b.usedAt.getTime() - a.usedAt.getTime());
  erase.push(...(isExecutive ? others.slice(EXECUTIVE_PLACES_KEPT - 1) : others).map((r) => r.placeKey));
  return { write, erase };
}
