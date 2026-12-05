// lib/raise-rules.ts
//
// The rules of raising an incident, in ONE place so that the form (components/raise) and the server (app/api/incidents/route.ts) cannot disagree.
// Until 2026-12-05 only the browser enforced them; a direct call to the route could store a 300-character job title, an invented priority or no contact number at all.
// Pure functions, no database and no framework: guarded by lib/raise-rules.test.ts.

import { INCIDENT_PRIORITY } from "./constants";

/** Executive CUG numbers start with 943479 (ten digits), plus two executive exceptions. */
export const EXECUTIVE_CUG_REGEX = /^(?:943479\d{4}|9434778966|9434776105)$/;
/** A department PAX is five digits. */
export const DEPT_PAX_REGEX = /^\d{5}$/;
/** A SAIL personal number: one letter and six digits. */
export const SAIL_PNO_PATTERN = /^[A-Za-z]\d{6}$/;

export const JOB_TITLE_MAX = 25;
export const DESCRIPTION_MAX = 20_000;

const PRIORITIES: readonly string[] = Object.values(INCIDENT_PRIORITY);

/** Executives (ticket numbers starting with 4) must give a CUG number; everybody else a department PAX or an executive CUG. */
export function isValidContactNumber(value: string, isExecutive: boolean): boolean {
  return isExecutive
    ? EXECUTIVE_CUG_REGEX.test(value)
    : DEPT_PAX_REGEX.test(value) || EXECUTIVE_CUG_REGEX.test(value);
}

export interface RaiseSubmission {
  incidentType?: unknown;
  priority?: unknown;
  jobTitle?: unknown;
  description?: unknown;
  location?: unknown;
  contactNumber?: unknown;
  affectedTicketNo?: unknown;
}

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** The first broken rule as a sentence for the person, or null when the submission is acceptable. */
export function validateRaiseSubmission(
  body: RaiseSubmission | null | undefined,
  user: { ticketNo?: string | null }
): string | null {
  if (!body || typeof body !== "object") return "Validation failed: the request is not a valid incident.";

  const incidentType = text(body.incidentType);
  if (!incidentType || incidentType.length > 120) return "Validation failed: Incident Type is required.";

  if (typeof body.priority !== "string" || !PRIORITIES.includes(body.priority.trim())) {
    return "Validation failed: Priority must be Low, Medium or High.";
  }

  const jobTitle = text(body.jobTitle);
  if (!jobTitle) return "Validation failed: Job Title is required.";
  if (jobTitle.length > JOB_TITLE_MAX) return `Validation failed: Job Title cannot exceed ${JOB_TITLE_MAX} characters.`;

  const description = text(body.description);
  if (!description) return "Validation failed: Description is required.";
  if (description.length > DESCRIPTION_MAX) return "Validation failed: Description is too long.";

  const location = text(body.location);
  if (!location) return "Validation failed: Location is required.";
  if (location.length > 255) return "Validation failed: Location is too long.";

  const isExecutive = String(user.ticketNo ?? "").startsWith("4");
  if (!isValidContactNumber(text(body.contactNumber), isExecutive)) {
    return isExecutive
      ? "Validation failed: Enter a valid 10-digit executive CUG mobile number."
      : "Validation failed: Enter a valid 5-digit Dept PAX No. or 10-digit executive CUG No.";
  }

  if (incidentType.toLowerCase() === "ess password") {
    const target = text(body.affectedTicketNo);
    if (!/^\d{6}$/.test(target)) return "Validation failed: Enter a valid 6-digit Ticket No. for the ESS password reset.";
    if (target === user.ticketNo) {
      return "Validation failed: You cannot raise a password reset incident for yourself.";
    }
  }

  return null;
}
