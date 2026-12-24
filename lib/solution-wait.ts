// lib/solution-wait.ts
//
// WHEN THE ADMIN HAS GIVEN THE SOLUTION, THE CALLER ANSWERS FIRST (the owner, 2026-12-17). Pure: no screen, no database.
//   A SOLUTION IS GIVEN when the trail holds, in the current round of work, one of: a password reset (ESS or SAP), a complete "Report: Solved" (Telecom, ETL, a vendor, or the admin's own "Solution given" report). The admin is the judge: the only extra step is his own "Solution given" button for work that leaves no such entry.
//   A round of work starts again at a re-opening and at the caller's "Not resolved": a solution before that no longer counts.
//   WHILE IT STANDS the caller sees the three answers (Resolved, Not resolved, Close) and the admin's form is OFF (the box, Submit, Resolve, the referrals): for SOLUTION_WAIT_DAYS days. It opens again when the caller says "Not resolved", or re-opens a Resolved or Closed incident (a new round, like a new incident), or when the days have passed without an answer (then the admin may Resolve it, or close it as "User Unresponsive").
//   EXCEPT a caller who is not a DSP employee (CISF, a contractor; lib/outside-caller.ts): they have no IMS sign in to answer with, so I make nobody wait for them; the support team confirms by phone and may Resolve at once.
//   If the caller Closes the incident first, it is Closed and the admin's work is dropped (nothing more can be added to a Closed incident).
// Used by lib/incident-view-rules.ts (what to show), lib/incident-access.ts (the server holds the admin's form too), lib/requestor-answer.ts. Tested by lib/solution-wait.test.ts.
import { INCIDENT_STATUS, RESOLUTION_ACTIONS } from "./constants";
import { solvedReportOf, type TrailEntryLike } from "./field-report";
import { isOutsideCall, type OnBehalfTarget } from "./on-behalf";

export const SOLUTION_WAIT_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** An entry as the trail has it; the words may be missing (a trail read only for its dates). */
export type WaitEntry = Omit<TrailEntryLike, "comment"> & { comment?: string };
const whole = (trail: readonly WaitEntry[] | null | undefined): TrailEntryLike[] => (trail ?? []).map((e) => ({ ...e, comment: e.comment ?? "" }));

/** The entry that gave the solution in the current round of work, or null. */
export function solutionEntryOf(trail: readonly WaitEntry[] | null | undefined): TrailEntryLike | null {
  const t = whole(trail);
  let from = 0;
  t.forEach((e, i) => { if (e.action === RESOLUTION_ACTIONS.NOT_RESOLVED || e.action === RESOLUTION_ACTIONS.RE_OPEN) from = i + 1; });
  return solvedReportOf(t.slice(from))?.entry ?? null;
}

/** A solution stands: given in this round of work (the caller has not said it is not solved, and has not re-opened). */
export const solutionStands = (trail: readonly WaitEntry[] | null | undefined): boolean => solutionEntryOf(trail) !== null;

/** The moment until which the caller has the first word, or null when no solution stands (or its time is not known). */
export function callerAnswerDue(trail: readonly WaitEntry[] | null | undefined): number | null {
  const e = solutionEntryOf(trail);
  const at = e?.timestamp ? new Date(e.timestamp).getTime() : NaN;
  return Number.isNaN(at) ? null : at + SOLUTION_WAIT_DAYS * DAY_MS;
}

export interface WaitTarget extends OnBehalfTarget { status: string; auditTrail?: readonly WaitEntry[] | null }

/** The admin's form is off: a solution stands, the incident is still Processed, and the caller still has the first word. */
export function waitingForCaller(incident: WaitTarget, now: Date = new Date()): boolean {
  // a caller who is not a DSP employee has no IMS sign in to answer with, so the support team confirms by phone and I make them wait for nothing (lib/on-behalf.ts isOutsideCall)
  if (isOutsideCall(incident)) return false;
  if (incident.status !== INCIDENT_STATUS.PROCESSED || !solutionStands(incident.auditTrail)) return false;
  const due = callerAnswerDue(incident.auditTrail);
  return due === null || now.getTime() < due;
}

/** A solution was given and the caller did not answer within the days: the admin may Resolve the incident himself (or close it as "User Unresponsive"). */
export function callerSilent(incident: WaitTarget, now: Date = new Date()): boolean {
  return incident.status === INCIDENT_STATUS.PROCESSED && solutionStands(incident.auditTrail) && !waitingForCaller(incident, now);
}

/** "20 Dec 2026" for the note on the admin's form. */
export const dueDay = (due: number): string => new Date(due).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
