// lib/duplicate-incident.ts
//
// THE SERVER'S SECOND LOCK AGAINST THE SAME INCIDENT BEING RAISED TWICE (the first lock is the Submit button, which switches off the moment it is pressed: hooks/useSingleFlight.ts).
// The button cannot help when the answer is lost on a slow line and the person presses again after the button came back, when the form is open in two tabs, or when the browser sends the request twice.
// Rule (owner, 2026-12-12, "for double safety"): the same person raising an incident with the same type, title, description, location, contact number and priority, about the same employee, within 2 minutes of the first, gets the FIRST incident back, not a second one. After 2 minutes it is a new incident (somebody may really have the same trouble again).
// Pure, so tests can pin it (lib/duplicate-incident.test.ts); the database lookup is in lib/incident-repo-typeorm.ts and the route is app/api/incidents/route.ts.

export const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

export interface Submission {
  incidentType?: string | null;
  jobTitle?: string | null;
  description?: string | null;
  location?: string | null;
  contactNo?: string | null;
  priority?: string | null;
  /** the employee it is about, when raised on somebody's behalf */
  affectedTicketNo?: string | null;
  /** the caller who is not a DSP employee ("NAME (ORGANISATION)"), when there is one: I treat two different callers with the same words as two incidents */
  jobFrom?: string | null;
}

/** Spaces and capitals do not make a different incident. */
const norm = (v: string | null | undefined): string => String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** One line that is equal for two submissions exactly when they count as the same one. */
export function submissionKey(s: Submission): string {
  return [s.incidentType, s.jobTitle, s.description, s.location, s.contactNo, s.priority, s.affectedTicketNo, s.jobFrom].map(norm).join("␟");
}

export const isSameSubmission = (a: Submission, b: Submission): boolean => submissionKey(a) === submissionKey(b);

/** The moment from which an earlier incident still counts as the same one. */
export const duplicateSince = (now: Date): Date => new Date(now.getTime() - DUPLICATE_WINDOW_MS);
