// lib/raise-area-pax.ts
//
// THE AREA PAX AN EXECUTIVE MAY GIVE. An executive's own contact number is a CUG mobile, which reaches only that person. So that the admin, or a vendor, can also talk to the PEOPLE at the affected area (to learn the details, or to guide a fix on the spot), an executive may
// give one more number: a PAX that works at that place. It is OPTIONAL, but when given it must come with the executive's confirmation that the PAX is working, because many PAX numbers are dead: an unconfirmed number is refused, never stored.
// Only an executive is asked (everybody else's contact number already IS a PAX). Pure, shared by the form and the server (lib/raise-rules.ts), so the two cannot disagree; guarded by lib/raise-area-pax.test.ts.
import { DEPT_PAX_REGEX } from "./raise-rules";

const clean = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

export const AREA_PAX_SHAPE_MESSAGE = "Enter a 5-digit PAX starting with 4, or leave this empty.";
export const AREA_PAX_CONFIRM_MESSAGE = "Tick the box to confirm that this PAX is working.";

/** The first problem with what was given, as a sentence, or null when it is fine (nothing given is fine; so is anything given by a person who is not asked). */
export function areaPaxProblem(isExecutive: boolean, areaPax: unknown, confirmed: unknown): string | null {
  const pax = clean(areaPax);
  if (!isExecutive || !pax) return null;
  if (!DEPT_PAX_REGEX.test(pax)) return AREA_PAX_SHAPE_MESSAGE;
  return confirmed === true ? null : AREA_PAX_CONFIRM_MESSAGE;
}

/** The PAX to keep with the incident: only an executive's, only when it is a PAX and confirmed working; otherwise nothing (null). */
export function areaPaxToKeep(isExecutive: boolean, areaPax: unknown, confirmed: unknown): string | null {
  return isExecutive && !areaPaxProblem(true, areaPax, confirmed) && clean(areaPax) ? clean(areaPax) : null;
}
