// lib/incident-view-rules.ts
//
// WHAT A PERSON MAY SEE AND DO ON AN INCIDENT'S PAGE, as plain functions (tested by lib/incident-view-rules.test.ts). Until 2026-12-08 these rules were spread over the page and the action form (and written twice); the screens now only ask here.
//   viewerFlags      who the viewer is for this incident (requestor, admin, the assigned team, ...) and which buttons follow from it
//   actionFormKind   which of the role forms the person gets
//   formDisabled     whether that form is greyed out right now
//   lifecycle        the progress line at the top (Raised, In progress, then the fork into Resolved and Closed) and where the incident stands on it
//   finalEntryIndex  which entry of the audit trail is the last "resolved"/"closed" one (it is drawn in green)
// The server stays the authority (app/api/incidents/[id]); this only decides what to show.
import { isBamsTypeName } from "@/lib/bams-type";
import { AUDIT_ACTIONS, INCIDENT_STATUS, INCIDENT_TYPES, RESOLUTION_ACTIONS, TEAMS, USER_ROLES } from "@/lib/constants";
import type { AuditEntryDTO, IncidentDTO } from "@/lib/types";
import { isAffectedPerson, isOwnerOf } from "@/lib/on-behalf";
import { canFileReport, isReportAction } from "@/lib/field-report";
import { resolvedByRequestor } from "@/lib/closing-rules";
import { lastAnswerIsNotResolved, resetStands, waitingForSupport } from "@/lib/requestor-answer";
import { callerAnswerDue, callerSilent, dueDay, solutionStands, waitingForCaller } from "@/lib/solution-wait";
import { waitingForVendor, VENDOR_HOLD_NOTE } from "@/lib/vendor-wait";
import { adminMayNotAct, canReferToSpAdmin, isReferredToSpAdmin } from "@/lib/sp-admin-referral";

export interface Viewer { role?: string; ticketNo?: string; department?: string | null }

export interface ViewerFlags {
  isAdmin: boolean;
  /** the SP Admin (every general incident, and the system ones); an admin who is not the SP Admin has only the general ones */
  isSpAdmin: boolean;
  /** the admin has handed this incident to the SP Admin: that admin's form is on hold, the SP Admin's is open */
  referredToSpAdmin: boolean;
  /** the Refer to SP Admin button is offered (lib/sp-admin-referral.ts) */
  canReferToSpAdmin: boolean;
  /** the incident is the viewer's own: they raised it, or it was raised on their behalf (lib/on-behalf.ts) */
  isRequestor: boolean;
  /** raised on the viewer's behalf by somebody else */
  isAffected: boolean;
  isTelecomUser: boolean;
  isEtlUser: boolean;
  isAssignedAMC: boolean;
  /** Does the person get the "take action" area at all? */
  showActionArea: boolean;
  /** Resolved or Closed (or being resolved right now, before the server has answered). */
  isResolved: boolean;
  showResetButton: boolean;
  showSapResetButton: boolean;
  /** The incident is Resolved and it is the viewer's own: a card with what was done and a way to re-open it if the problem comes back. */
  resolvedForYou: boolean;
  /** The viewer resolved it themselves (stars and words), so the card thanks them. */
  resolvedByYou: boolean;
  /** The requestor may close an incident that is being worked on. */
  canUserClose: boolean;
  /** The admin has given the solution and the caller has not answered: the caller sees the three answers (Resolved, Not resolved, Close) (lib/solution-wait.ts). */
  canUserAnswer: boolean;
  /** A solution was given and the caller stayed silent for the waiting days: the admin's own "Resolve" is on again (it was "Solution given" before). */
  callerSilent: boolean;
  /** The person attends jobs and the incident is in their hands: the report form is shown (lib/field-report.ts). */
  canReport: boolean;
}

const sameName = (a: string | null | undefined, b: string) => (a ?? "").toLowerCase() === b.toLowerCase();

export function viewerFlags(user: Viewer | null | undefined, incident: IncidentDTO, optimisticallyResolved = false, now: Date = new Date()): ViewerFlags {
  const role = user?.role;
  const trail = incident.auditTrail ?? [];
  const typeName = incident.incidentType?.name;
  const isAdmin = role === USER_ROLES.ADMIN || role === USER_ROLES.SYS_ADMIN;
  const isSpAdmin = role === USER_ROLES.SYS_ADMIN;
  // a person with no ticket number is nobody's requestor (two missing numbers are not "the same number"); the person an incident was raised FOR is its requestor too
  const isRequestor = isOwnerOf(user, incident);
  const isAffected = isAffectedPerson(user, incident);
  const isTelecomUser = role === USER_ROLES.TELECOM_USER;
  const isEtlUser = role === USER_ROLES.ETL;
  const isAssignedTelecomUser = user?.department === TEAMS.TELECOM && incident.assignedTeam === TEAMS.TELECOM;
  const isNetworkAMC = role === USER_ROLES.NETWORK_AMC && sameName(typeName, INCIDENT_TYPES.NETWORK);
  const isBiometricAMC = role === USER_ROLES.BIOMETRIC_AMC && isBamsTypeName(typeName);
  const isAssignedAMC = (isNetworkAMC || isBiometricAMC) && incident.status.toLowerCase() !== INCIDENT_STATUS.NEW.toLowerCase();
  const showActionArea = isAdmin || isRequestor || isAssignedTelecomUser || isAssignedAMC || isTelecomUser || isEtlUser;
  const isResolved = incident.status === INCIDENT_STATUS.RESOLVED || incident.status === INCIDENT_STATUS.CLOSED || optimisticallyResolved;
  // a reset stands until the person says it did not work (lib/requestor-answer.ts): then the Reset button comes back
  const hasBeenReset = resetStands(trail);
  const showResetButton = isAdmin && !isResolved && sameName(typeName, INCIDENT_TYPES.ESS_PASSWORD) && incident.status !== INCIDENT_STATUS.NEW && !hasBeenReset;
  const showSapResetButton = isAdmin && !isResolved && Boolean(typeName?.toLowerCase().includes("sap password")) && incident.status !== INCIDENT_STATUS.NEW && !hasBeenReset;
  // Resolved is final (lib/closing-rules.ts): nobody confirms it; the person who raised it only sees it and may re-open it
  const resolvedForYou = isRequestor && incident.status === INCIDENT_STATUS.RESOLVED;
  const resolvedByYou = resolvedForYou && resolvedByRequestor(trail);
  const canUserClose = isRequestor && incident.status === INCIDENT_STATUS.PROCESSED;
  const canUserAnswer = isRequestor && incident.status === INCIDENT_STATUS.PROCESSED && solutionStands(trail);
  const silent = callerSilent(incident, now);
  const canReport = canFileReport(role, incident);
  const referredToSpAdmin = isReferredToSpAdmin(incident);
  return { isAdmin, isSpAdmin, referredToSpAdmin, canReferToSpAdmin: canReferToSpAdmin(role, incident), isRequestor, isAffected, isTelecomUser, isEtlUser, isAssignedAMC, showActionArea, isResolved, showResetButton, showSapResetButton, resolvedForYou, resolvedByYou, canUserClose, canUserAnswer, callerSilent: silent, canReport };
}

export type ActionFormKind = "admin" | "telecom" | "etl" | "amc" | "requestor";

/** Which form the person gets; the first that fits, in this order. null: no form. */
export function actionFormKind(f: Pick<ViewerFlags, "isAdmin" | "isTelecomUser" | "isEtlUser" | "isAssignedAMC" | "isRequestor">): ActionFormKind | null {
  if (f.isAdmin) return "admin";
  if (f.isTelecomUser) return "telecom";
  if (f.isEtlUser) return "etl";
  if (f.isAssignedAMC) return "amc";
  if (f.isRequestor) return "requestor";
  return null;
}

/** The requestor re-opened it or said it is not solved, and the support team has not answered yet. */
export const wasReopened = (incident: IncidentDTO): boolean => waitingForSupport(incident.auditTrail);

/** Is the form greyed out and unusable right now? */
export function formDisabled(f: Pick<ViewerFlags, "isAdmin" | "isRequestor" | "isAssignedAMC" | "isTelecomUser" | "isEtlUser"> & { isSpAdmin?: boolean }, incident: IncidentDTO, now: Date = new Date()): boolean {
  const s = incident.status;
  // the admin gave the solution: the caller answers first (lib/solution-wait.ts)
  if (f.isAdmin && !f.isRequestor && waitingForCaller(incident, now)) return true;
  // referred to the Network or Biometric team: I make the admin wait until the team writes (lib/vendor-wait.ts)
  if (f.isAdmin && waitingForVendor(incident)) return true;
  // handed to the SP Admin: the admin who handed it over waits; the SP Admin's own form is open
  if (f.isAdmin && !f.isSpAdmin && adminMayNotAct(USER_ROLES.ADMIN, incident, f.isRequestor)) return true;
  const finished = s === INCIDENT_STATUS.RESOLVED || s === INCIDENT_STATUS.CLOSED;
  if (f.isAdmin && (s === INCIDENT_STATUS.PENDING_TELECOM_ACTION || s === INCIDENT_STATUS.PENDING_ETL || finished)) return true;
  if (f.isRequestor && !f.isAdmin && (s === INCIDENT_STATUS.NEW || (s === INCIDENT_STATUS.PROCESSED && wasReopened(incident)))) return true;
  if (f.isAssignedAMC && s === INCIDENT_STATUS.PENDING_TELECOM_ACTION) return true;
  if ((f.isTelecomUser || f.isEtlUser) && finished) return true;
  return false;
}

// ---------------------------------------------------------------- the progress line

export type StepState = "done" | "current" | "upcoming";
export interface LifecycleStep { key: "raised" | "progress" | "resolved" | "closed"; label: string; /** one plain line that tells the two endings apart (only on the two endings) */ hint?: string; state: StepState }

/** What each ending means, in the simplest words: the progress line shows them so nobody mixes the two up. */
export const ENDING_HINTS = { resolved: "The work was done. The problem is solved.", closed: "No service is needed any more. It is not solved." } as const;

/** The progress line is a FORK: Raised, In progress, then two parallel endings, Resolved and Closed (lib/closing-rules.ts: neither comes after the other). The ending the incident reached is "done" (ticked), the other stays "upcoming". "In progress" is worded by the real status when it is one of the pending-with-a-team states. A reopened incident is back at "In progress". */
export function lifecycle(status: string): LifecycleStep[] {
  const resolved = status === INCIDENT_STATUS.RESOLVED;
  const closed = status === INCIDENT_STATUS.CLOSED;
  const at = resolved || closed ? 2 : status === INCIDENT_STATUS.NEW ? 0 : 1;
  const early = (i: number): StepState => (i < at ? "done" : i === at ? "current" : "upcoming");
  return [
    { key: "raised", label: "Raised", state: early(0) },
    { key: "progress", label: status.startsWith("Pending") ? status : "In progress", state: early(1) },
    { key: "resolved", label: "Resolved", hint: ENDING_HINTS.resolved, state: resolved ? "done" : "upcoming" },
    { key: "closed", label: "Closed", hint: ENDING_HINTS.closed, state: closed ? "done" : "upcoming" },
  ];
}

// ---------------------------------------------------------------- the audit trail

const isFinalAction = (action: string) => { const a = action.toLowerCase(); return action !== RESOLUTION_ACTIONS.NOT_RESOLVED && (a.includes("resolved") || a.includes("closed")); };
export const isFinalEntry = (entry: Pick<AuditEntryDTO, "action">) => isFinalAction(entry.action);

/** Index of the last entry that resolves or closes the incident; -1 when there is none. */
export function finalEntryIndex(trail: readonly Pick<AuditEntryDTO, "action">[]): number {
  for (let i = trail.length - 1; i >= 0; i--) if (isFinalAction(trail[i].action)) return i;
  return -1;
}

// ---------------------------------------------------------------- why the form is greyed out

/** One line that says why the form is on hold (shown above it), or null when it is not. */
export function formHoldNote(kind: ActionFormKind | null, incident: Pick<IncidentDTO, "status" | "auditTrail"> & Partial<Pick<IncidentDTO, "assignedTeam">>, disabled: boolean): string | null {
  if (!disabled || !kind) return null;
  const s = incident.status;
  if (s === INCIDENT_STATUS.PENDING_TELECOM_ACTION) return "With the Telecom team. This form opens again when they have answered.";
  if (s === INCIDENT_STATUS.PENDING_ETL) return "With the ETL team. This form opens again when they have answered.";
  if (s === INCIDENT_STATUS.RESOLVED || s === INCIDENT_STATUS.CLOSED) return `This incident is ${s.toLowerCase()}. Nothing more can be added.`;
  if (kind === "admin" && waitingForCaller(incident)) {
    const due = callerAnswerDue(incident.auditTrail);
    return `You have given the solution. The caller answers first.${due === null ? "" : ` This form opens again if the caller says it is not solved, or on ${dueDay(due)} if there is no answer.`}`;
  }
  if (kind === "admin" && waitingForVendor(incident)) return VENDOR_HOLD_NOTE;
  if (kind === "admin" && isReferredToSpAdmin(incident)) return "This incident is with the SP Admin now. The SP Admin will look after it from here.";
  if (kind === "requestor" && s === INCIDENT_STATUS.NEW) return "This form opens once the support team has processed your incident.";
  if (kind === "requestor" && lastAnswerIsNotResolved(incident.auditTrail)) return "You told the support team it is not solved. They will answer it here.";
  if (kind === "requestor") return "You have re-opened this incident. The support team will answer it here.";
  return null;
}

/** "Mohd Anwar Ullah" gives "MA": the first letters of the first and the last word. */
export function initialsOf(name: string | null | undefined): string {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// ---------------------------------------------------------------- editing a comment

/** May this person edit this audit entry? Only the author, once, while the incident is Processed, and never a password-reset entry or a report. `why` is the tooltip of the pencil. */
export function commentEditRule(entry: Pick<AuditEntryDTO, "action" | "author" | "isEdited">, userName: string | null | undefined, incidentStatus: string): { allowed: boolean; why: string } {
  const isAuthor = Boolean(userName) && userName === entry.author;
  const isReset = entry.action === AUDIT_ACTIONS.PASSWORD_RESET || entry.action === AUDIT_ACTIONS.SAP_PASSWORD_RESET;
  const isReport = isReportAction(entry.action);
  const processed = incidentStatus === INCIDENT_STATUS.PROCESSED;
  const allowed = isAuthor && !entry.isEdited && processed && !isReset && !isReport;
  const why = !isAuthor ? "Can only edit your own comments" : entry.isEdited ? "Already edited once" : isReset ? "A password reset cannot be edited" : isReport ? "A report cannot be edited" : !processed ? "Cannot edit unless status is Processed" : "Edit comment";
  return { allowed, why };
}
