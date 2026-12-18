// lib/closing-rules.ts
//
// THE TWO ENDINGS OF AN INCIDENT, WHO MAY CLOSE IT, AND WHO MAY RE-OPEN IT (the owner, 2026-12-18). Pure: no screen, no database.
//   * RESOLVED and CLOSED are two different endings, neither comes after the other. Resolved = the work was done: the person who raised the incident said so (with stars), or the admin resolved it after the person stayed silent for the waiting days (lib/solution-wait.ts). Closed = no solution was needed or possible: the person said they need no service any more, or the admin closed it with a reason.
//   * Nobody "accepts and closes" a Resolved incident any more: Resolved is final.
//   * The person who raised the incident closes it while it is being worked on, with one of USER_CLOSING_REASONS (it does NOT say the problem was solved).
//   * An admin closes a Processed incident directly, with one of ADMIN_CLOSING_REASONS (Beyond the Scope of C&IT, Duplicate, ...). I do not let him close a New one, one that is with Telecom / ETL, or one that has ended. Telecom, ETL and the two vendors can never close.
//   * The person who raised the incident may re-open an ENDED incident (Resolved or Closed, whoever ended it) for REOPEN_WINDOW_DAYS (15) days after it ended, with a reason. A re-opening starts a new round of work: the old report no longer counts (lib/field-report.ts). Nobody else changes an ended incident.
//   * Only the person who raised the incident rates (the stars): an admin's "Resolve" carries no rating.
// Used by lib/incident-access.ts (the server enforces it), lib/incident-update-rules.ts (the reasons), lib/incident-view-rules.ts and the incident page (what to show).

import { AUDIT_ACTIONS, INCIDENT_STATUS, RESOLUTION_ACTIONS } from "./constants";

export const REOPEN_WINDOW_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The reasons an admin may give when closing an unresolved (Processed) incident. "Beyond the Scope of C&IT" is the one used most: the fix lies with someone else (my choice, 2026-12-18); it was "Out of Scope", which did not say whose scope. I never show this list to the person who raised the incident. */
export const ADMIN_CLOSING_REASONS = ["Beyond the Scope of C&IT", "User Unresponsive", "Referred to External Department", "Duplicate Incident", "Resolved by User"] as const;
/** The reasons the requestor may give when closing an incident that is still being worked on. */
export const USER_CLOSING_REASONS = ["Problem solved on its own", "I was able to fix the issue myself", "This is no longer a priority", "The issue is related to Hardware/OS", "Other"] as const;

export interface DatedEntry { action: string; /** the words of the entry (a report is read from them: lib/solution-wait.ts) */ comment?: string; timestamp?: string | Date; /** the stars on the entry: only the person who raised the incident rates */ rating?: number | null }

const at = (t: string | Date | undefined): number => (t ? new Date(t).getTime() : NaN);
const lastWhere = (trail: readonly DatedEntry[] | null | undefined, match: (e: DatedEntry) => boolean): number | null => {
  let best: number | null = null;
  for (const e of trail ?? []) {
    const t = at(e.timestamp);
    if (match(e) && !Number.isNaN(t) && (best === null || t > best)) best = t;
  }
  return best;
};

/** When the incident ended: the newest "Resolved" or "Closed" entry (a trail with neither counts from its newest entry). */
export function endedAt(trail: readonly DatedEntry[] | null | undefined): number | null {
  return lastWhere(trail, (e) => e.action === "Resolved" || e.action === "Closed") ?? lastWhere(trail, () => true);
}

/** The person who raised the incident said it is solved (stars and words), as opposed to the admin resolving it: the last "Resolved" entry carries stars, and only that person rates (lib/requestor-answer.ts). Such an incident needs nobody's confirmation. */
export function resolvedByRequestor(trail: readonly DatedEntry[] | null | undefined): boolean {
  let last: DatedEntry | undefined;
  for (const e of trail ?? []) if (e.action === "Resolved") last = e;
  return Boolean(last && last.rating !== null && last.rating !== undefined);
}

/** The last moment the requestor may re-open an ended (Resolved or Closed) incident, or null when it is not known. */
export function reopenDeadline(trail: readonly DatedEntry[] | null | undefined): number | null {
  const c = endedAt(trail);
  return c === null ? null : c + REOPEN_WINDOW_DAYS * DAY_MS;
}

export interface CloseTarget { status: string; auditTrail?: readonly DatedEntry[] | null }

/** Why the ADMIN cannot close this incident now (the message), or null when he can. */
export function adminCloseProblem(incident: CloseTarget): string | null {
  switch (incident.status) {
    case INCIDENT_STATUS.PROCESSED:
      return null;
    case INCIDENT_STATUS.RESOLVED:
      return "This incident is already resolved.";
    case INCIDENT_STATUS.CLOSED:
      return "This incident is already closed.";
    case INCIDENT_STATUS.NEW:
      return "A new incident has to be accepted first.";
    default:
      return "The incident is with another team. It can be closed after their report.";
  }
}

/** Why the REQUESTOR cannot re-open this ENDED incident (the message), or null when they can. */
export function reopenProblem(incident: CloseTarget, now: Date = new Date()): string | null {
  if (incident.status !== INCIDENT_STATUS.CLOSED && incident.status !== INCIDENT_STATUS.RESOLVED) return "Only an incident that has ended is re-opened here.";
  const until = reopenDeadline(incident.auditTrail);
  if (until !== null && now.getTime() > until) return `The ${REOPEN_WINDOW_DAYS} days in which an incident can be re-opened are over. Please raise a new incident.`;
  return null;
}

/** The reasons the closing person may choose from, by their role and the state: [] when that person cannot close in that state. */
export function allowedClosingReasons(who: "admin" | "requestor", status: string): readonly string[] {
  if (status !== INCIDENT_STATUS.PROCESSED) return [];
  return who === "admin" ? ADMIN_CLOSING_REASONS : USER_CLOSING_REASONS;
}

// ---------------------------------------------------------------- the words of the audit trail

/**
 * The heading an audit entry is shown under: the stored action, in words (the re-open entry is stored as "re_open").
 * The referral is stored as "Referred to Vendor" (the vendor gate reads that exact name, so I never rename it); on the screen it reads "Referred to Network AMC" or "Referred to Biometric AMC", told apart by the entry's own first line (old entries say "vendor", new ones "Team").
 */
export function actionLabel(action: string, comment = ""): string {
  if (action === AUDIT_ACTIONS.REFERRED_TO_VENDOR) return /biometric/i.test(comment.split("\n")[0]) ? "Referred to Biometric AMC" : "Referred to Network AMC";
  if (action === RESOLUTION_ACTIONS.RE_OPEN) return "Re-opened";
  if (action === RESOLUTION_ACTIONS.NOT_RESOLVED) return "Not resolved";
  if (action === AUDIT_ACTIONS.EDIT_COMMENT) return "Comment edited";
  return action;
}
