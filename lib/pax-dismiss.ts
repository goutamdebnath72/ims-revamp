// lib/pax-dismiss.ts
//
// DELETING A CARD OF THE PAX DIRECTORY CHECK (my request, 2026-12-24). A card is one line of the check (lib/pax-anomalies.ts): this department, this place, this PAX. "Delete" means "do not show this card again, to anybody", and NOTHING ELSE:
//   - the sightings (ims.location_pax) are never touched: the Raise form offers a PAX from them after two different days (lib/locationPaxRepo.ts) and the intranet's omnibar answers PAX questions with them (dsp-shared/paxReported), so deleting a card
//     must not change what either of them says;
//   - the master PAX directory is never touched either (only the intranet's PAX editor writes it).
// The deleted cards are one small table of their own (sql/postgres/24_pax_card_dismissed.sql, lib/paxAnomalyRepo.ts). Once deleted, a card stays deleted (even if people use the number again); the schema owner can bring one back with one line of SQL (the file says how).
// Pure; the reading and writing is lib/paxAnomalyRepo.ts.
import { placeKey } from "./raise-location";

/** What makes a card the same card: the same department, the same place (the key the sightings use) and the same PAX. */
export const dismissKey = (departmentCode: number, location: string, paxNo: string): string => `${departmentCode}|${placeKey(location)}|${paxNo}`;

interface CardId {
  departmentCode: number;
  location: string;
  paxNo: string;
}

/** The cards that are still to be shown. */
export function withoutDismissed<T extends CardId>(cards: readonly T[], dismissed: ReadonlySet<string>): T[] {
  return dismissed.size === 0 ? [...cards] : cards.filter((c) => !dismissed.has(dismissKey(c.departmentCode, c.location, c.paxNo)));
}

/** The browser's request to delete a card: a department code, a place and a PAX (five digits, starting with 4, as the sightings hold). Anything else is refused. */
export function readDeleteRequest(body: unknown): CardId | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const { departmentCode, location, paxNo } = b;
  if (typeof departmentCode !== "number" || !Number.isInteger(departmentCode)) return null;
  if (typeof location !== "string" || !location.trim() || location.length > 255) return null;
  if (typeof paxNo !== "string" || !/^4\d{4}$/.test(paxNo)) return null;
  return { departmentCode, location, paxNo };
}
