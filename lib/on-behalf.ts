// lib/on-behalf.ts
//
// INCIDENTS RAISED ON SOMEBODY ELSE'S BEHALF (an admin's "Another User", or the colleague of an ESS password reset), in one place, for the server (who may see and answer an incident) and the screens (what to say) alike.
// The rule, from the owner (2026-12-09): the AFFECTED person must see the incident in their own sign-in, and there it must say, plainly and loudly, WHO raised it on their behalf.
//   - the person who raised it stays the incident's requestor (lib/raise-subject.ts); the affected person is recorded in `affectedUser` (the incident's affected_user_id) and by ticket in `affectedTicketNo`;
//   - the affected person is treated like the requestor for what they may do (see it, comment, accept a resolution and close it): it is their problem, and they are the one who can say it is solved;
//   - a person with no ticket number is nobody's requestor or affected person (two missing numbers are not "the same number").
//   - a CALLER WHO IS NOT A DSP EMPLOYEE (CISF, a contractor; lib/outside-caller.ts) has no ticket and no sign-in: I keep "NAME (ORGANISATION)" as the incident's "Job from", the admin who raised it stays the requestor, and my screens say so to the support team.
// Pure: no database, no session. Guarded by lib/on-behalf.test.ts.

export interface PersonRef {
  ticketNo?: string | null;
  name?: string | null;
  department?: { name?: string | null } | null;
}

export interface OnBehalfTarget {
  requestor?: PersonRef | null;
  affectedUser?: PersonRef | null;
  affectedTicketNo?: string | null;
  /** "NAME (ORGANISATION)" of a caller who is not a DSP employee, when I raised the incident for one */
  jobFrom?: string | null;
}

const clean = (v: unknown): string => String(v ?? "").trim();

/** The ticket number of the person the incident is about, when that is somebody other than the person who raised it; null for an ordinary incident. */
export function affectedTicketOf(incident: OnBehalfTarget | null | undefined): string | null {
  const ticket = clean(incident?.affectedUser?.ticketNo) || clean(incident?.affectedTicketNo);
  if (!ticket || ticket === clean(incident?.requestor?.ticketNo)) return null;
  return ticket;
}

/** Raised on the phone for a caller who is not a DSP employee (lib/outside-caller.ts): there is no affected person and nobody who can answer in IMS, so the support team confirms with the caller by phone. */
export function isOutsideCall(incident: OnBehalfTarget | null | undefined): boolean {
  return clean(incident?.jobFrom) !== "" && affectedTicketOf(incident) === null;
}

/** The affected person (not the one who raised it) is the viewer. */
export function isAffectedPerson(user: { ticketNo?: string | null } | null | undefined, incident: OnBehalfTarget | null | undefined): boolean {
  const mine = clean(user?.ticketNo);
  return mine !== "" && mine === affectedTicketOf(incident);
}

/** The viewer raised the incident. */
export function isRaiserOf(user: { ticketNo?: string | null } | null | undefined, incident: OnBehalfTarget | null | undefined): boolean {
  const mine = clean(user?.ticketNo);
  return mine !== "" && mine === clean(incident?.requestor?.ticketNo);
}

/** The incident is the viewer's own: they raised it, or it was raised for them. This is what "the requestor" means for what a person may see and do. */
export function isOwnerOf(user: { ticketNo?: string | null } | null | undefined, incident: OnBehalfTarget | null | undefined): boolean {
  return isRaiserOf(user, incident) || isAffectedPerson(user, incident);
}

/** What to say about an incident raised on somebody's behalf, from the viewer's side: null for an ordinary incident. */
export type OnBehalfView =
  | { kind: "for-you"; by: { name: string; ticketNo: string; department: string | null } }
  | { kind: "by-you"; forWhom: { name: string | null; ticketNo: string } }
  | { kind: "other"; by: { name: string; ticketNo: string; department: string | null }; forWhom: { name: string | null; ticketNo: string } }
  | { kind: "caller-by-you"; caller: string }
  | { kind: "caller"; caller: string; by: { name: string; ticketNo: string; department: string | null } };

export function onBehalfView(user: { ticketNo?: string | null } | null | undefined, incident: OnBehalfTarget | null | undefined): OnBehalfView | null {
  const affected = affectedTicketOf(incident);
  const raiser = incident?.requestor;
  const caller = clean(incident?.jobFrom);
  const by = { name: clean(raiser?.name) || `ticket ${clean(raiser?.ticketNo)}`, ticketNo: clean(raiser?.ticketNo), department: clean(raiser?.department?.name) || null };
  if (!affected) {
    if (!caller) return null;
    return isRaiserOf(user, incident) ? { kind: "caller-by-you", caller } : { kind: "caller", caller, by };
  }
  const forWhom = { name: clean(incident?.affectedUser?.name) || null, ticketNo: affected };
  if (isAffectedPerson(user, incident)) return { kind: "for-you", by };
  if (isRaiserOf(user, incident)) return { kind: "by-you", forWhom };
  return { kind: "other", by, forWhom };
}

/** The affected person's name for a line of text: the name when it is known, else "ticket 123456". */
export const affectedLabel = (forWhom: { name: string | null; ticketNo: string }): string => forWhom.name ?? `ticket ${forWhom.ticketNo}`;
