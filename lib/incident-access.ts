// lib/incident-access.ts
//
// Who may SEE an incident, who may CHANGE it, and who may edit an audit comment. These are the rules the screens already follow (the incident page, its action forms and the dashboards' lists), written once here so that the API routes can
// enforce them on the server too; before this, the routes only asked "is somebody signed in?". Pure functions, no database and no session: the routes pass the signed-in user and the incident they have loaded. Guarded by lib/incident-access.test.mjs.
// Each check answers { ok: true } or { ok: false, status, message } so that a route can answer with it directly.

import { INCIDENT_STATUS, USER_ROLES, TEAMS, INCIDENT_TYPES, AUDIT_ACTIONS } from "./constants";
import type { SessionUserLike } from "./types";
import { isOwnerOf, type OnBehalfTarget } from "./on-behalf";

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
    (
      [
        INCIDENT_STATUS.PROCESSED,
        INCIDENT_STATUS.PENDING_TELECOM_ACTION,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ] as string[]
    ).includes(i.status),
  [USER_ROLES.BIOMETRIC_AMC]: (i) =>
    typeIs(i, "Biometric") &&
    ([INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.RESOLVED, INCIDENT_STATUS.CLOSED] as string[]).includes(i.status),
};

export function canViewIncident(
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null
): AccessResult {
  if (!user) return no(401, "Please sign in.");
  if (!incident) return no(404, "Incident not found");
  if (isAdmin(user) || isRequestorOf(user, incident)) return ok;
  const seen = user.role ? VENDOR_VIEW[user.role] : undefined;
  if (seen && seen(incident)) return ok;
  // 404, not 403: a person who may not see an incident learns nothing about whether its number exists.
  return no(404, "Incident not found");
}

// What each kind of person can send in a PATCH, from what their forms send.
const ONLY_COMMENT_AND_STATUS = new Set(["comment", "action", "status", "rating", "closingReason"]);
const COMMENT_ONLY = new Set(["comment", "action"]);
// The admin's own fields are checked by exclusion: anything may come from an admin.

function keysOf(body: Record<string, unknown> | null | undefined): string[] {
  return Object.keys(body ?? {}).filter((k) => body?.[k] !== undefined && body?.[k] !== null);
}

export function canUpdateIncident(
  user?: SessionUserLike | null,
  incident?: IncidentAccessTarget | null,
  body?: Record<string, unknown> | null
): AccessResult {
  const seen = canViewIncident(user, incident);
  if (!seen.ok) return seen;
  if (isAdmin(user)) return ok;
  const keys = keysOf(body);
  const isUnlock = body?.action === "UNLOCK_TYPE";
  const refuse = (): AccessResult => no(403, "You are not allowed to make this change.");

  // The person who raised it: add a comment, close it, accept a resolution or re-open it. Never the type, priority, team or a referral.
  if (isRequestorOf(user, incident) && incident) {
    if (isUnlock || keys.some((k) => !ONLY_COMMENT_AND_STATUS.has(k))) return refuse();
    const to = typeof body?.status === "string" ? body.status : undefined;
    if (to && !([INCIDENT_STATUS.CLOSED, INCIDENT_STATUS.PROCESSED] as string[]).includes(to)) return refuse();
    // closing needs the incident to be Processed or Resolved; re-opening (to Processed) only from Resolved.
    if (
      to === INCIDENT_STATUS.CLOSED &&
      !([INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.RESOLVED] as string[]).includes(incident.status)
    ) {
      return refuse();
    }
    // Re-opening (to Processed) is only from Resolved: not from Closed, and not as a way to take a New or referred (Pending Telecom/ETL) incident out of the admin's hands.
    if (to === INCIDENT_STATUS.PROCESSED && incident.status !== INCIDENT_STATUS.RESOLVED) return refuse();
    return ok;
  }

  // Telecom and ETL answer their referral: comments, and resolving it.
  if (user?.role === USER_ROLES.TELECOM_USER || user?.role === USER_ROLES.ETL) {
    if (isUnlock || keys.some((k) => !ONLY_COMMENT_AND_STATUS.has(k))) return refuse();
    if (body?.status && body.status !== INCIDENT_STATUS.RESOLVED) return refuse();
    return ok;
  }

  // The two vendors can only write a comment.
  if (user?.role === USER_ROLES.NETWORK_AMC || user?.role === USER_ROLES.BIOMETRIC_AMC) {
    if (isUnlock || keys.some((k) => !COMMENT_ONLY.has(k))) return refuse();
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
  return ok;
}
