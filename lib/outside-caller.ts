// lib/outside-caller.ts
//
// A CALLER WHO IS NOT A DSP EMPLOYEE (CISF, a contractor's man, a visitor). When a plant-wide or area network outage happens, whoever is affected rings the C&IT help desk, and the admin on duty raises the incident for them while they stay on the line.
// Such a caller has no ticket number and no IMS sign-in, so my "Another User" box (which needs a verified ticket) cannot hold them. I ask the admin for a NAME and an ORGANISATION instead.
// Where I keep it (no new column): the existing incident field `job_from` ("Job from" on the incident page, as in the old IMS) holds "NAME (ORGANISATION)". The server builds it from the two parts itself, and I never take a ready-made value from the browser.
// The admin who raised it stays the requestor, because the caller cannot sign in: the admin on duty is the one who rings the caller back and answers for the call.
// Pure: no screen, no database. I guard it with lib/outside-caller.test.ts.

export const CALLER_NAME_MAX = 60;
export const CALLER_ORG_MAX = 40;

/** The organisations an admin meets most; I offer them as one-tap choices, and anything else can be typed. */
export const CALLER_ORGANISATIONS = ["CISF", "Contractor", "Visitor"] as const;

/** I squeeze spaces to one, trim the ends and use capitals (the whole of IMS writes names and places in capitals). */
export const cleanCallerPart = (v: unknown): string => String(v ?? "").replace(/\s+/g, " ").trim().toUpperCase();

/** What is wrong with the name and organisation given, as a sentence for the admin, or null when both are good. */
export function callerProblem(name: unknown, org: unknown): string | null {
  const n = cleanCallerPart(name);
  const o = cleanCallerPart(org);
  if (n.length < 2) return "Write the caller's name.";
  if (n.length > CALLER_NAME_MAX) return `The name can have at most ${CALLER_NAME_MAX} letters.`;
  if (!/[A-Z]/.test(n)) return "The name must have letters.";
  if (o.length < 2) return "Write where the caller is from (for example CISF).";
  if (o.length > CALLER_ORG_MAX) return `The organisation can have at most ${CALLER_ORG_MAX} letters.`;
  return null;
}

/** "MILAN MANDAL (CISF)": the one line I keep on the incident and show to the support team. Empty when the parts are not good. */
export function callerLabel(name: unknown, org: unknown): string {
  return callerProblem(name, org) ? "" : `${cleanCallerPart(name)} (${cleanCallerPart(org)})`;
}
