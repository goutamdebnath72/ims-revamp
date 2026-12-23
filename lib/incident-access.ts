// lib/incident-access.ts
//
// Who may SEE an incident, who may CHANGE it, and who may edit an audit comment. These are the rules the screens already follow (the incident page, its action forms and the dashboards' lists), written once here so that the API routes can
// enforce them on the server too; before this, the routes only asked "is somebody signed in?". Pure functions, no database and no session: the routes pass the signed-in user and the incident they have loaded. Guarded by lib/incident-access.test.mjs.
// Each check answers { ok: true } or { ok: false, status, message } so that a route can answer with it directly.

import { vendorMayView } from "./troubleshooting";
import { isBamsTypeName } from "./bams-type";
import { INCIDENT_STATUS, USER_ROLES, TEAMS, INCIDENT_TYPES, AUDIT_ACTIONS, RESOLUTION_ACTIONS } from "./constants";
import type { SessionUserLike } from "./types";
import { isOwnerOf, isRaiserOf, type OnBehalfTarget } from "./on-behalf";
import { canFileReport, isReportAction } from "./field-report";
import { adminMayNotAct, adminMayNotSee } from "./sp-admin-referral";
import { adminCloseProblem, reopenProblem, type DatedEntry } from "./closing-rules";
import { callerAnswerDue, dueDay, waitingForCaller } from "./solution-wait";
import { waitingForVendor, VENDOR_HOLD_NOTE } from "./vendor-wait";

export type AccessResult = { ok: true } | { ok: false; status: number; message: string };

export interface IncidentAccessTarget {
  id: string;
  status: string;
  assignedTeam?: string | null;
  incidentType?: { name?: string | null } | null;
  requestor?: { ticketNo?: string | null } | null;
  /** set when it was raised on somebody's behalf (lib/on-behalf.ts): that person is treated as the requestor too */
  affectedUser?: OnBehalfTarget["affectedUser"];
  affectedTicketNo?: string | null;
  reportedOn?: string | Date | null;
  /** the dates in it decide when the admin may close and how long a closed incident can be re-opened (lib/closing-rules.ts) */
  auditTrail?: readonly DatedEntry[] | null;
}

export interface AuditEntryAccessTarget {
  id: string;
  incidentId: string;
  author: string;
  action: string;
  isEdited?: boolean;
}

const ok: AccessResult = { ok: true };
const no = (status: number, message: string): AccessResult => ({ ok: false, status, message });

const lower = (v: unknown): string => String(v ?? "").toLowerCase();
const isAdmin = (user?: SessionUserLike | null): boolean =>
  user?.role === USER_ROLES.ADMIN || user?.role === USER_ROLES.SYS_ADMIN;
const typeIs = (incident: IncidentAccessTarget | null | undefined, name: string): boolean =>
  lower(incident?.incidentType?.name) === lower(name);
/** "The requestor" for what a person may see and do: whoever raised the incident, or the person it was raised for (lib/on-behalf.ts). */
export const isRequestorOf = (
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null
): boolean => isOwnerOf(user, incident);

// The lists of each role (lib/incident-repo-typeorm.ts, getAllIncidents and the dashboard queries) show only these incidents; the page of a single incident follows the same limits.
const VENDOR_VIEW: Record<string, (i: IncidentAccessTarget) => boolean> = {
  [USER_ROLES.TELECOM_USER]: (i) =>
    typeIs(i, INCIDENT_TYPES.NETWORK) &&
    i.assignedTeam === TEAMS.TELECOM &&
    ([INCIDENT_STATUS.PENDING_TELECOM_ACTION, INCIDENT_STATUS.RESOLVED, INCIDENT_STATUS.CLOSED] as string[]).includes(
      i.status
    ),
  [USER_ROLES.ETL]: (i) =>
    typeIs(i, INCIDENT_TYPES.PC_PERIPHERALS) &&
    ([INCIDENT_STATUS.PENDING_ETL, INCIDENT_STATUS.RESOLVED, INCIDENT_STATUS.CLOSED] as string[]).includes(i.status),
  [USER_ROLES.NETWORK_AMC]: (i) =>
    typeIs(i, INCIDENT_TYPES.NETWORK) &&
    vendorMayView(i) &&
    (
      [
        INCIDENT_STATUS.PROCESSED,
        INCIDENT_STATUS.PENDING_TELECOM_ACTION,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ] as string[]
    ).includes(i.status),
  [USER_ROLES.BIOMETRIC_AMC]: (i) =>
    isBamsTypeName(i.incidentType?.name) &&
    vendorMayView(i) &&
    ([INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.RESOLVED, INCIDENT_STATUS.CLOSED] as string[]).includes(i.status),
};

export function canViewIncident(
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null
): AccessResult {
  if (!user) return no(401, "Please sign in.");
  if (!incident) return no(404, "Incident not found");
  // A system incident is never shown to an admin (it is the SP Admin's from the start): a number typed into the address bar gets "not found" too (lib/sp-admin-referral.ts).
  if (adminMayNotSee(user.role, incident.incidentType?.name, isRequestorOf(user, incident))) return no(404, "Incident not found");
  if (isAdmin(user) || isRequestorOf(user, incident)) return ok;
  const seen = user.role ? VENDOR_VIEW[user.role] : undefined;
  if (seen && seen(incident)) return ok;
  // 404, not 403: a person who may not see an incident learns nothing about whether its number exists.
  return no(404, "Incident not found");
}

// What each kind of person can send in a PATCH, from what their forms send.
const ONLY_COMMENT_AND_STATUS = new Set(["comment", "action", "status", "rating", "closingReason"]);
// Telecom, ETL and the two vendors write comments and file reports (lib/field-report.ts); resolving is the admin's alone.
const COMMENT_AND_REPORT = new Set(["comment", "action", "report"]);
// The admin's own fields are checked by exclusion: anything may come from an admin.

function keysOf(body: Record<string, unknown> | null | undefined): string[] {
  return Object.keys(body ?? {}).filter((k) => body?.[k] !== undefined && body?.[k] !== null);
}

export function canUpdateIncident(
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null,
  body?: Record<string, unknown> | null,
  now: Date = new Date()
): AccessResult {
  const seen = canViewIncident(user, incident);
  if (!seen.ok) return seen;
  // A report: only the roles that attend jobs, and only while the incident is in their hands.
  if (body?.report !== undefined && body?.report !== null && !canFileReport(user?.role, incident)) return no(403, "You cannot file a report on this incident now.");
  // Closing and re-opening (lib/closing-rules.ts): Resolved and Closed are two endings; an ended incident is changed only by its requestor re-opening it, within the time allowed.
  const to = typeof body?.status === "string" ? body.status : undefined;
  if (incident && (incident.status === INCIDENT_STATUS.CLOSED || incident.status === INCIDENT_STATUS.RESOLVED)) {
    if (!isRequestorOf(user, incident) || to !== INCIDENT_STATUS.PROCESSED) return no(403, `A ${incident.status.toLowerCase()} incident cannot be changed. Only the person who raised it can re-open it.`);
    const late = reopenProblem(incident, now);
    if (late) return no(403, late);
    if (keysOf(body).some((k) => !ONLY_COMMENT_AND_STATUS.has(k))) return no(403, "You are not allowed to make this change.");
    return ok;
  }
  if (isAdmin(user) && to === INCIDENT_STATUS.CLOSED && incident) {
    const early = adminCloseProblem(incident);
    if (early) return no(403, early);
  }
  // Handed to the SP Admin: the admin who referred it can read it, but the SP Admin looks after it now.
  if (adminMayNotAct(user?.role, incident ?? {}, isRequestorOf(user, incident))) return no(403, "This incident is with the SP Admin now. Only the SP Admin can change it.");
  // The admin has given the solution: the caller has the first word for SOLUTION_WAIT_DAYS days (lib/solution-wait.ts). Until the caller says it is not solved, or re-opens it, or the days pass, the admin changes nothing (the screen has the form off; the server holds it too). An admin who is the caller himself answers as the requestor does.
  if (isAdmin(user) && incident && !isRequestorOf(user, incident) && waitingForCaller(incident, now)) {
    const due = callerAnswerDue(incident.auditTrail);
    return no(403, `You gave the solution; the caller answers first.${due === null ? "" : ` This opens again on ${dueDay(due)}, or when the caller says it is not solved.`}`);
  }
  // Referred to the Network or Biometric team: I let the admin change nothing until the team has written (lib/vendor-wait.ts).
  if (isAdmin(user) && incident && waitingForVendor(incident)) return no(403, VENDOR_HOLD_NOTE);
  if (isAdmin(user)) return ok;
  const keys = keysOf(body);
  const isUnlock = body?.action === "UNLOCK_TYPE";
  const refuse = (): AccessResult => no(403, "You are not allowed to make this change.");

  // The person who raised it: add a comment, say it is solved or not solved, close it, accept a resolution or re-open it. Never the type, priority, team or a referral.
  if (isRequestorOf(user, incident) && incident) {
    if (isUnlock || keys.some((k) => !ONLY_COMMENT_AND_STATUS.has(k))) return refuse();
    const to = typeof body?.status === "string" ? body.status : undefined;
    if (to && !([INCIDENT_STATUS.CLOSED, INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.RESOLVED] as string[]).includes(to)) return refuse();
    // "it is solved" (Resolved, with stars) only while the incident is Processed; the words and stars are checked by lib/requestor-answer.ts
    if (to === INCIDENT_STATUS.RESOLVED && (incident.status !== INCIDENT_STATUS.PROCESSED || body?.action !== RESOLUTION_ACTIONS.USER_RESOLVE)) return refuse();
    // closing is only while the incident is Processed (an ended one is handled above)
    if (to === INCIDENT_STATUS.CLOSED && incident.status !== INCIDENT_STATUS.PROCESSED) return refuse();
    // Re-opening (to Processed) belongs to an ended incident (handled above, within its time): not a way to take a New or referred (Pending Telecom/ETL) incident out of the admin's hands.
    if (to === INCIDENT_STATUS.PROCESSED) return refuse();
    return ok;
  }

  // Telecom, ETL and the two vendors: comments and reports. Never the status (a report by Telecom or ETL hands the incident back to C&IT by itself), the type, the priority or a referral.
  if (
    user?.role === USER_ROLES.TELECOM_USER ||
    user?.role === USER_ROLES.ETL ||
    user?.role === USER_ROLES.NETWORK_AMC ||
    user?.role === USER_ROLES.BIOMETRIC_AMC
  ) {
    if (isUnlock || keys.some((k) => !COMMENT_AND_REPORT.has(k))) return refuse();
    return ok;
  }

  return refuse();
}

// An audit comment may be edited by its author only, once, while the incident is Processed, and never a password-reset line, ESS or SAP (components/EditableComment.tsx).
export function canEditAuditEntry(
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null,
  entry?: AuditEntryAccessTarget | null
): AccessResult {
  if (!user) return no(401, "Please sign in.");
  if (!entry || !incident || entry.incidentId !== incident.id) return no(404, "Entry not found");
  const seen = canViewIncident(user, incident);
  if (!seen.ok) return seen;
  const refuse = (): AccessResult => no(403, "You are not allowed to edit this comment.");
  if (!user.name || entry.author !== user.name) return refuse();
  if (entry.isEdited) return refuse();
  if (incident.status !== INCIDENT_STATUS.PROCESSED) return refuse();
  if (entry.action === AUDIT_ACTIONS.PASSWORD_RESET || entry.action === AUDIT_ACTIONS.SAP_PASSWORD_RESET) return refuse();
  if (isReportAction(entry.action)) return refuse();
  return ok;
}

/**
 * Who may SEE the pictures attached to an incident (lib/incident-images.ts): the administrator, the super administrator and the person the incident concerns. The pictures are meant for C&IT's own people (the owner, 2026-12-11), so a vendor
 * who may see the incident itself does not see them.
 */
export function canViewImages(user?: SessionUserLike | null, incident?: IncidentAccessTarget | null): AccessResult {
  if (!user) return no(401, "Please sign in.");
  if (!incident) return no(404, "Incident not found");
  if (isAdmin(user) || isRequestorOf(user, incident)) return ok;
  return no(404, "Incident not found");
}

/** Who may ADD a picture: only the person who raised the incident (on somebody's behalf too: the raiser), and the number and the time are checked by lib/incident-images.ts uploadProblem. */
export function canAddImages(user?: SessionUserLike | null, incident?: IncidentAccessTarget | null): AccessResult {
  if (!user) return no(401, "Please sign in.");
  if (!incident) return no(404, "Incident not found");
  if (!isRaiserOf(user, incident)) return no(403, "Only the person who raised the incident can add pictures to it.");
  return ok;
}
