// lib/raise-pax-listed.ts
//
// THE OPTIONAL "LISTED IN THE PAX DIRECTORY" TICK for a department PAX that a person TYPES into the Contact Number box (owner, 2026-12-09). The number itself always goes with the incident. What the tick decides is whether the number is also RECORDED as a sighting at the place
// (lib/raise-pax.ts: it is then offered to the next person once seen on enough days, and compared with the master directory on the PAX check page). People type PAX numbers carelessly, so only a number the person vouches for, or one that was already on offer for the place
// (picked from the list, or typed as the same number), is recorded; an unticked typing is kept with its incident and nowhere else.
//   - Asked only of a non-executive (an executive gives a CUG), only for a 5-digit PAX, only once a place is given, and only when the number is not already on offer there.
//   - The tick belongs to the number it was given for: change the number and the tick is gone (the form keeps the number it was ticked for, not a yes/no).
// Pure, shared by the form and the server's decision (the server records only what the form says is listed); guarded by lib/raise-pax-listed.test.ts.
import { DEPT_PAX_REGEX } from "./raise-rules";
import { cleanPlace } from "./raise-location";

const clean = (v: unknown): string => String(v ?? "").trim();

/** Is the tick asked for? A typed department PAX, a place, and the number not already on offer there. */
export function askListedTick(isExecutive: boolean, contactNumber: unknown, location: unknown, offered: readonly string[]): boolean {
  const pax = clean(contactNumber);
  return !isExecutive && DEPT_PAX_REGEX.test(pax) && cleanPlace(location) !== "" && !offered.includes(pax);
}

/** Is the number to be recorded as listed (a sighting)? A number already on offer needs no tick; any other needs the tick, which was given for exactly this number. */
export function paxIsListed(isExecutive: boolean, contactNumber: unknown, location: unknown, offered: readonly string[], tickedFor: string): boolean {
  const pax = clean(contactNumber);
  if (isExecutive || !DEPT_PAX_REGEX.test(pax) || cleanPlace(location) === "") return false;
  return offered.includes(pax) || tickedFor === pax;
}
