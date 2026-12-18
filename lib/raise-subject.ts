// lib/raise-subject.ts
//
// WHO THE INCIDENT IS ABOUT, in one place, for the form (components/raise) and the server (app/api/incidents) alike. The rule, from the owner:
//   - raising for yourself: everything that is filled in or checked comes from the signed-in person's own record;
//   - raising on behalf of somebody else (an admin's "Another User", or the colleague of an ESS password reset): EVERYTHING that is filled in or checked (department, contact number rule and number, remembered locations)
//     comes from the affected person's ticket number, and nothing of the person raising it is used.
// The person raising is still recorded as the requestor of the incident; the form says plainly that it is raised on behalf of the affected person.
// Pure, so tests can pin it. The database lookups live in lib/raiseSubjectRepo.ts and the form's hooks.

import { isTicketNo } from "dsp-shared/ticketNo";
import { callerLabel, callerProblem } from "./outside-caller";

/** What the employee table says about one person, as far as the form needs. */
export interface PersonFacts {
  ticketNo: string;
  name?: string | null;
  /** the department CODE (the only thing used to find the department) */
  code?: number | string | null;
  /** the CUG / PAX held in the employee record */
  contactNo?: string | null;
}

/** The person the incident is about: nobody yet (a ticket still to be typed or verified), or somebody, with `other` true when they are not the person raising it. */
export type RaiseSubject =
  | { known: false; other: true }
  | { known: true; other: boolean; ticketNo: string; name: string | null; department: { code?: number | string | null }; contactNo: string | null; /** a caller who is not a DSP employee (lib/outside-caller.ts): I have no ticket number and no record for them */ caller?: true };

const known = (p: PersonFacts, other: boolean): RaiseSubject => ({ known: true, other, ticketNo: p.ticketNo, name: p.name ?? null, department: { code: p.code }, contactNo: p.contactNo ?? null });

/** The ESS-password colleague first (that incident is always about them), then an admin's "Another User", else the signed-in person. `undefined` means the ticket is not verified yet. */
export function whoIsItAbout(o: {
  essPasswordType: boolean;
  essAffected: PersonFacts | undefined;
  otherMode: boolean;
  otherFound: PersonFacts | undefined;
  /** An admin's "Another User" who is not a DSP employee (CISF, a contractor): the name and organisation the admin typed; null when the box is for a DSP employee. */
  outsideCaller?: { name: string; org: string } | null;
  me: PersonFacts;
}): RaiseSubject {
  if (o.essPasswordType) return o.essAffected ? known(o.essAffected, true) : { known: false, other: true };
  if (o.otherMode && o.outsideCaller) {
    if (callerProblem(o.outsideCaller.name, o.outsideCaller.org)) return { known: false, other: true };
    return { known: true, other: true, ticketNo: "", name: callerLabel(o.outsideCaller.name, o.outsideCaller.org), department: { code: null }, contactNo: null, caller: true };
  }
  if (o.otherMode) return o.otherFound ? known(o.otherFound, true) : { known: false, other: true };
  return known(o.me, false);
}

/** How the server finds the person an incident is about, from what the form sent: the same order as above. Only an admin may raise for "another user" (the form offers it to nobody else). */
export type SubjectRef = { kind: "self" } | { kind: "ticket"; ticketNo: string } | { kind: "id"; id: string } | { kind: "caller"; label: string };

export function pickSubjectRef(
  raiser: { role?: string | null },
  body: { incidentType?: unknown; affectedTicketNo?: unknown; affectedUserId?: unknown; callerName?: unknown; callerOrg?: unknown }
): SubjectRef {
  const type = String(body.incidentType ?? "").trim().toLowerCase();
  const ticket = String(body.affectedTicketNo ?? "").trim();
  if (type === "ess password" && isTicketNo(ticket)) return { kind: "ticket", ticketNo: ticket };
  const id = String(body.affectedUserId ?? "").trim();
  const isAdmin = raiser.role === "admin" || raiser.role === "sys_admin";
  if (isAdmin && id) return { kind: "id", id };
  // a caller who is not a DSP employee: the admin gave me a name and an organisation instead of a ticket (lib/outside-caller.ts); I make the label here and never take it from the browser
  const label = callerLabel(body.callerName, body.callerOrg);
  if (isAdmin && label) return { kind: "caller", label };
  return { kind: "self" };
}
