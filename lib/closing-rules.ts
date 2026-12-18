// lib/closing-rules.ts
//
// WHO MAY CLOSE AN INCIDENT, WHEN, AND WHO MAY RE-OPEN IT (the owner, 2026-12-12). Pure: no screen, no database.
//   * The person who raised the incident has the FIRST right to close it: after "Resolved" they accept and close it (with stars) or re-open it. Nobody else is asked first.
//   * Only then the admin or super-admin: when the person has not answered within ADMIN_CLOSE_AFTER_DAYS (7) days of "Resolved", the admin may close it, with the reason "No response from the user after resolution". Before that, an admin cannot close a Resolved incident.
//   * An admin still closes an unresolved (Processed) incident directly, with one of the reasons below (Out of Scope, Duplicate, ...). He cannot close a New one or one that is with Telecom / ETL. Telecom, ETL and the two vendors can never close.
//   * The person who raised the incident may re-open a CLOSED one (closed by themselves or by the admin) for REOPEN_WINDOW_DAYS (15) days after it was closed, with a reason. (A Resolved incident can be re-opened at any time, as before.) A re-opening starts a new round of work: the old report no longer counts (lib/field-report.ts).
//   * Only the person who raised the incident rates (the stars): an admin's "Resolve" carries no rating.
// Used by lib/incident-access.ts (the server enforces it), lib/incident-update-rules.ts (the reasons), lib/incident-view-rules.ts and the incident page (what to show).

import { AUDIT_ACTIONS, INCIDENT_STATUS, RESOLUTION_ACTIONS } from "./constants";

export const ADMIN_CLOSE_AFTER_DAYS = 7;
export const REOPEN_WINDOW_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The reasons an admin may give when closing an unresolved (Processed) incident. */
export const ADMIN_CLOSING_REASONS = ["Out of Scope", "User Unresponsive", "Referred to External Department", "Duplicate Incident", "Resolved by User"] as const;
/** The one reason for closing a Resolved incident that the requestor never answered. */
export const NO_RESPONSE_REASON = "No response from the user after resolution";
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

/** When the incident was last marked Resolved (the entry "Resolved"); a Resolved incident without such an entry counts from its newest entry. */
export function resolvedAt(trail: readonly DatedEntry[] | null | undefined): number | null {
  return lastWhere(trail, (e) => e.action === "Resolved") ?? lastWhere(trail, () => true);
}

/** When the incident was last closed. */
export function closedAt(trail: readonly DatedEntry[] | null | undefined): number | null {
  return lastWhere(trail, (e) => e.action === "Closed") ?? lastWhere(trail, () => true);
}

/** The person who raised the incident said it is solved (stars and words), as opposed to the admin resolving it: the last "Resolved" entry carries stars, and only that person rates (lib/requestor-answer.ts). Such an incident needs nobody's confirmation. */
export function resolvedByRequestor(trail: readonly DatedEntry[] | null | undefined): boolean {
  let last: DatedEntry | undefined;
  for (const e of trail ?? []) if (e.action === "Resolved") last = e;
  return Boolean(last && last.rating !== null && last.rating !== undefined);
}

/** The moment from which the admin may close a Resolved incident, or null when it is not known. */
export function adminMayCloseFrom(trail: readonly DatedEntry[] | null | undefined): number | null {
  const r = resolvedAt(trail);
  return r === null ? null : r + ADMIN_CLOSE_AFTER_DAYS * DAY_MS;
}

/** The last moment the requestor may re-open a Closed incident, or null when it is not known. */
export function reopenDeadline(trail: readonly DatedEntry[] | null | undefined): number | null {
  const c = closedAt(trail);
  return c === null ? null : c + REOPEN_WINDOW_DAYS * DAY_MS;
}

export interface CloseTarget { status: string; auditTrail?: readonly DatedEntry[] | null }

/** Why the ADMIN cannot close this incident now (the message), or null when he can. */
export function adminCloseProblem(incident: CloseTarget, now: Date = new Date()): string | null {
  switch (incident.status) {
    case INCIDENT_STATUS.PROCESSED:
      return null;
    case INCIDENT_STATUS.RESOLVED: {
      const from = adminMayCloseFrom(incident.auditTrail);
      if (from !== null && now.getTime() < from) return `The person who raised the incident can accept or re-open it until ${new Date(from).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}. You can close it after that.`;
      return null;
    }
    case INCIDENT_STATUS.CLOSED:
      return "This incident is already closed.";
    case INCIDENT_STATUS.NEW:
      return "A new incident has to be accepted first.";
    default:
      return "The incident is with another team. It can be closed after their report.";
  }
}

/** Why the REQUESTOR cannot re-open this CLOSED incident (the message), or null when they can. (Re-opening a Resolved one is always possible and is not decided here.) */
export function reopenClosedProblem(incident: CloseTarget, now: Date = new Date()): string | null {
  if (incident.status !== INCIDENT_STATUS.CLOSED) return "Only a closed incident is re-opened here.";
  const until = reopenDeadline(incident.auditTrail);
  if (until !== null && now.getTime() > until) return `The ${REOPEN_WINDOW_DAYS} days in which a closed incident can be re-opened are over. Please raise a new incident.`;
  return null;
}

/** The reasons the closing person may choose from, by their role and the state: [] when no reason is asked (accepting a resolution). */
export function allowedClosingReasons(who: "admin" | "requestor", status: string): readonly string[] {
  if (who === "admin") return status === INCIDENT_STATUS.RESOLVED ? [NO_RESPONSE_REASON] : ADMIN_CLOSING_REASONS;
  return status === INCIDENT_STATUS.PROCESSED ? USER_CLOSING_REASONS : [];
}

// ---------------------------------------------------------------- the words of the audit trail

/** The heading an audit entry is shown under: the stored action, in words (the re-open entry is stored as "re_open"). */
export function actionLabel(action: string): string {
  if (action === RESOLUTION_ACTIONS.RE_OPEN) return "Re-opened";
  if (action === RESOLUTION_ACTIONS.NOT_RESOLVED) return "Not resolved";
  if (action === AUDIT_ACTIONS.EDIT_COMMENT) return "Comment edited";
  return action;
}
