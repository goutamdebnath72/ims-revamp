// lib/sp-admin-referral.ts
//
// THE ADMIN'S WAY TO HAND A GENERAL INCIDENT TO THE SP ADMIN (the owner, 2026-12-12). Pure: no screen, no database.
// The setup (lib/constants SYSTEM_INCIDENT_TYPES, lib/incident-repo-typeorm.ts applyCategoryFilter):
//   - a SYSTEM incident (SAP, Jagriti, SBI payment gateway, web application development ...) is never shown to an admin: it belongs to the SP Admin from the start, so it needs no referral;
//   - a GENERAL incident belongs to the admin. When the admin cannot or should not handle it, "Refer to SP Admin" hands it over:
//       the server writes one audit entry "Referred to SP Admin" (the admin's reason is in it) and sets the incident's team to "SP Admin"; the status stays Processed, so the SP Admin works it like any incident (resolve, close);
//       the admin keeps SEEING it (his list, the page, the trail) but his form is on hold: "With the SP Admin". An admin cannot move an incident to a System type to get rid of it either (the type list he gets has none): the referral is the one clear way.
//   - the SP Admin hears a bell for it, as for a new system incident (lib/new-incident-alert.ts).
// The rules the server applies are here (referralProblem, adminMayNotSee, adminMayNotAct, systemTypeProblem); the screens ask the same functions.
import { AUDIT_ACTIONS, INCIDENT_STATUS, TEAMS, USER_ROLES } from "./constants";
import { isSystemIncident } from "./incident-helpers";

export interface ReferralTarget {
  status: string;
  assignedTeam?: string | null;
  incidentType?: { name?: string | null } | string | null;
  auditTrail?: readonly { action: string; author?: string | null; authorDesignation?: string | null }[] | null;
}

const isRole = (role: string | null | undefined, wanted: string) => role === wanted;
export const isSystemType = (typeName?: string | null): boolean => isSystemIncident({ incidentType: typeName ?? null });

/** Has the admin already handed this incident to the SP Admin? */
export function isReferredToSpAdmin(incident?: Pick<ReferralTarget, "assignedTeam" | "auditTrail"> | null): boolean {
  if (!incident) return false;
  return incident.assignedTeam === TEAMS.SP_ADMIN || (incident.auditTrail ?? []).some((e) => e.action === AUDIT_ACTIONS.REFERRED_TO_SP_ADMIN);
}

/** Who handed it over (the author of the referral entry), "" when unknown. */
export function referredBy(incident?: Pick<ReferralTarget, "auditTrail"> | null): string {
  const e = [...(incident?.auditTrail ?? [])].reverse().find((x) => x.action === AUDIT_ACTIONS.REFERRED_TO_SP_ADMIN);
  return (e?.author ?? "").trim();
}

/** The designation of the one who handed it over, as the database has it today (it arrives with the audit entry), or null. */
export function referredByDesignation(incident?: Pick<ReferralTarget, "auditTrail"> | null): string | null {
  const e = [...(incident?.auditTrail ?? [])].reverse().find((x) => x.action === AUDIT_ACTIONS.REFERRED_TO_SP_ADMIN);
  return e?.authorDesignation ?? null;
}

export const SP_ADMIN_REASON_MIN_WORDS = 3;

/** The reason the admin writes: the SP Admin must know why it was handed over. */
export function reasonProblem(reason: string): string | null {
  return reason.trim().split(/\s+/).filter(Boolean).length >= SP_ADMIN_REASON_MIN_WORDS ? null : "Please write the reason in a few words, so the SP Admin knows why you are referring this incident.";
}

/** May this person see the Refer to SP Admin button now? Only an admin (the SP Admin already has every general incident), on a general incident that has been accepted (Processed) and not yet handed over. */
export function canReferToSpAdmin(role: string | null | undefined, incident: ReferralTarget | null | undefined): boolean {
  if (!incident || !isRole(role, USER_ROLES.ADMIN)) return false;
  const type = typeof incident.incidentType === "string" ? incident.incidentType : incident.incidentType?.name;
  return incident.status === INCIDENT_STATUS.PROCESSED && !isSystemType(type) && !isReferredToSpAdmin(incident);
}

/** The server's answer to a referral: the message to show, or null when it may go on. */
export function referralProblem(p: { role?: string; incident: ReferralTarget; reason: string }): string | null {
  if (!isRole(p.role, USER_ROLES.ADMIN)) return p.role === USER_ROLES.SYS_ADMIN ? "You are the SP Admin: this incident is already yours to look after." : "Only an admin can refer an incident to the SP Admin.";
  const type = typeof p.incident.incidentType === "string" ? p.incident.incidentType : p.incident.incidentType?.name;
  if (isSystemType(type)) return "This is a system incident. It is already with the SP Admin.";
  if (p.incident.status !== INCIDENT_STATUS.PROCESSED) return "An incident is referred to the SP Admin once the call has been accepted (the first reply) and while it is still open.";
  if (isReferredToSpAdmin(p.incident)) return "This incident has already been referred to the SP Admin.";
  return reasonProblem(p.reason);
}

/** A system incident is not shown to an admin (unless the admin raised it: then it is theirs as a requestor). */
export function adminMayNotSee(role: string | null | undefined, typeName: string | null | undefined, isRequestor: boolean): boolean {
  return isRole(role, USER_ROLES.ADMIN) && !isRequestor && isSystemType(typeName);
}

/** After the referral the admin cannot change the incident (the SP Admin looks after it), unless it is the admin's own incident as a requestor. */
export function adminMayNotAct(role: string | null | undefined, incident: Pick<ReferralTarget, "assignedTeam" | "auditTrail">, isRequestor: boolean): boolean {
  return isRole(role, USER_ROLES.ADMIN) && !isRequestor && isReferredToSpAdmin(incident);
}

/** An admin does not move an incident to a System type (it would vanish from his list): the answer is a message, or null. */
export function systemTypeProblem(role: string | null | undefined, newType: unknown): string | null {
  return isRole(role, USER_ROLES.ADMIN) && typeof newType === "string" && isSystemType(newType) ? "A system type is for the SP Admin. Use Refer to SP Admin to hand this incident over." : null;
}

/** What is written into the referral's audit entry. */
export const spAdminReferralComment = (reason: string): string => `Referred to the SP Admin.\n\n---\n${reason.trim()}`;
