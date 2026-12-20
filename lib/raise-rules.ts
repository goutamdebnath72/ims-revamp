// lib/raise-rules.ts
//
// The rules of raising an incident, in ONE place so that the form (components/raise) and the server (app/api/incidents/route.ts) cannot disagree.
// Until 2026-12-05 only the browser enforced them; a direct call to the route could store a 300-character job title, an invented priority or no contact number at all.
// Pure functions, no database and no framework: guarded by lib/raise-rules.test.ts.

import { INCIDENT_PRIORITY } from "./constants";
import { DEPT_PAX_REGEX, EXECUTIVE_CUG_REGEX, isExecutiveTicket, isValidContactNumber } from "dsp-shared/contactNo";
import { isTicketNo } from "dsp-shared/ticketNo";

// The contact-number rules live once, in dsp-shared/contactNo (the intranet's and ESS's searches read the same ones); they are re-exported here so the Raise form keeps its imports.
export { DEPT_PAX_REGEX, EXECUTIVE_CUG_REGEX, isExecutiveTicket, isValidContactNumber };

/** A SAIL personal number: one letter and six digits. */
export const SAIL_PNO_PATTERN = /^[A-Za-z]\d{6}$/;

// My rule, 2026-12-20: a job title may have 35 letters (it was 25). This is the only place the number is written; the form, its checklist and the server all read it.
export const JOB_TITLE_MAX = 35;
export const DESCRIPTION_MAX = 20_000;

const PRIORITIES: readonly string[] = Object.values(INCIDENT_PRIORITY);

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

/** The first broken rule as a sentence for the person, or null when the submission is acceptable. `subjectTicketNo` is the ticket of the person the incident is about (lib/raise-subject.ts): the contact-number rule is theirs, not that of the person raising it; without it, the signed-in person is the subject. */
export function validateRaiseSubmission(
  body: RaiseSubmission | null | undefined,
  user: { ticketNo?: string | null },
  subjectTicketNo?: string | null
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

  const isExecutive = isExecutiveTicket(subjectTicketNo ?? user.ticketNo);
  if (!isValidContactNumber(text(body.contactNumber), isExecutive)) {
    return isExecutive
      ? "Validation failed: Enter a valid 10-digit executive CUG mobile number."
      : "Validation failed: Enter a valid 5-digit Dept PAX No. starting with 4, or a 10-digit executive CUG No.";
  }

  if (incidentType.toLowerCase() === "ess password") {
    const target = text(body.affectedTicketNo);
    if (!isTicketNo(target)) return "Validation failed: Enter a valid 6-digit Ticket No. for the ESS password reset.";
    if (target === user.ticketNo) {
      return "Validation failed: You cannot raise a password reset incident for yourself.";
    }
  }

  return null;
}
