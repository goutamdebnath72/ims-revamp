// lib/public-people.ts
//
// WHAT OF A PERSON LEAVES THE SERVER. The incident lists and the incident page load the requestor and the affected person as whole database rows, and a whole row holds things no screen of IMS shows or needs:
// the stored password hash, the SAIL personal number, the two e-mail addresses, the ESS user id. They must not be in the answer: anybody who can see an incident (an employee his own, a vendor the network ones, a telecom or ETL man his department's)
// could read them in the browser's network tab, for every person on every incident.
// `withoutPrivateFields` removes those keys wherever they sit in an answer (it works on the JSON the browser would receive, so the types and dates stay as they were), and `userForViewer` is the short record the user lookup returns.
// Everything the screens use stays: id, role, name, ticket number, designation, department, contact number (the people who solve an incident need it), the dates.
// One exception: on a single incident an administrator keeps the SAIL P/No (`keptFor`), because the SAP password reset is done on it.
// Exports: PRIVATE_KEYS, withoutPrivateFields, keptFor, userForViewer. Read by every route that returns incidents or a person; tested by lib/public-people.test.ts.

import { USER_ROLES } from "@/lib/constants";

/** Keys of a person's row that never go to a browser. */
export const PRIVATE_KEYS: readonly string[] = ["password", "sailPNo", "emailId", "emailIdNic", "essUserId"];

/** The same data with the private keys taken out at every depth. `keep` names keys that this reader may see (see `keptFor`). */
export function withoutPrivateFields<T>(data: T, keep: readonly string[] = []): T {
  return JSON.parse(JSON.stringify(data, (key, value) => (PRIVATE_KEYS.includes(key) && !keep.includes(key) ? undefined : value)));
}

/** What an administrator may still see on a single incident: the SAIL P/No of the people it is about. The SAP password reset works on it (the dialog needs it, and the audit entry of a reset names it anyway). Everybody else: nothing. */
export function keptFor(viewer: { role?: string } | null | undefined): readonly string[] {
  return viewer?.role === USER_ROLES.ADMIN || viewer?.role === USER_ROLES.SYS_ADMIN ? ["sailPNo"] : [];
}

interface PersonRow { id: string; role: string; name: string; ticketNo: string; designation?: string | null; contactNo?: string | null; passwordLastChanged?: Date | string | null; department?: unknown }

/** The user lookup's answer: the name, ticket number, designation, department and contact number (the raise form fills an incident's contact number from it, as before). The date of the last password change goes only to an administrator and to the person himself. */
export function userForViewer(person: PersonRow, viewer: { role?: string; ticketNo?: string }) {
  const trusted = viewer.role === USER_ROLES.ADMIN || viewer.role === USER_ROLES.SYS_ADMIN || (!!viewer.ticketNo && viewer.ticketNo === person.ticketNo);
  return withoutPrivateFields({
    id: person.id,
    role: person.role,
    name: person.name,
    ticketNo: person.ticketNo,
    designation: person.designation ?? null,
    department: person.department ?? null,
    contactNo: person.contactNo ?? null,
    ...(trusted ? { passwordLastChanged: person.passwordLastChanged ?? null } : {}),
  });
}
