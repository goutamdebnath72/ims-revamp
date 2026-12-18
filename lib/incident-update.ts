// lib/incident-update.ts
//
// WHAT IS SENT WHEN SOMEONE ACTS ON AN INCIDENT, and the words of its dialogs, as plain functions (tested by lib/incident-update.test.ts). Moved out of the page so that the page only shows and sends.
//   buildUpdatePayload   a comment, a change of type or priority, a referral to Telecom or ETL
//   resolutionPayload    resolve, close, accept and close, re-open
//   the closing reasons, the dialog title, when "confirm" stays disabled
//   splitComment / joinComment   an audit comment is "system part --- person's part"; only the person's part is edited
import { DIALOG_CONTEXTS, INCIDENT_STATUS, RESOLUTION_ACTIONS, TEAMS } from "@/lib/constants";
import type { IncidentDTO } from "@/lib/types";
import type { ReportInput } from "@/lib/field-report";
import type { AdminRecord } from "@/lib/troubleshooting";
import { ADMIN_CLOSING_REASONS, NO_RESPONSE_REASON, USER_CLOSING_REASONS } from "@/lib/closing-rules";

export interface IncidentPatchPayload {
  action?: string;
  comment?: string;
  newType?: string | null;
  newPriority?: string | null;
  status?: string;
  assignedTeam?: string;
  telecomTasks?: string[];
  etlTasks?: string[];
  rating?: number | null;
  closingReason?: string | null;
  /** A report filed by the person (lib/field-report.ts), alone or sent along with Resolve. */
  report?: ReportInput;
  /** The admin's troubleshooting by phone (lib/troubleshooting.ts), alone. */
  troubleshooting?: AdminRecord;
  /** The admin hands the job to a vendor (lib/troubleshooting.ts), alone. */
  referToVendor?: "network_vendor" | "biometric_vendor";
  /** The admin hands a general incident to the SP Admin; the comment is the reason (lib/sp-admin-referral.ts). */
  referToSpAdmin?: boolean;
  /** The admin was filling the first-reply form (components/incident/action/FirstReplyForm.tsx): the server judges it against any first reply already there (lib/first-reply-race.ts). */
  firstReply?: boolean;
}

export interface UpdateInput {
  comment?: string;
  newType?: string | null;
  newPriority?: string | null;
  action?: string;
  telecomTasks?: string[];
  etlTasks?: string[];
  assignedTeam?: string;
  status?: string;
  firstReply?: boolean;
}

/** The body to PATCH, or null when there is nothing to send (no comment, no referral, no type change, no unlock). */
export function buildUpdatePayload(incident: Pick<IncidentDTO, "status">, data: UpdateInput): IncidentPatchPayload | null {
  if (!data.comment && !data.telecomTasks && !data.etlTasks && data.action !== "UNLOCK_TYPE" && !data.newType) return null;
  const payload: IncidentPatchPayload = { ...data };
  // the first answer to a New incident makes it Processed
  if (incident.status === INCIDENT_STATUS.NEW && !payload.status) payload.status = INCIDENT_STATUS.PROCESSED;
  if (data.telecomTasks) {
    payload.assignedTeam = TEAMS.TELECOM;
    payload.status = INCIDENT_STATUS.PENDING_TELECOM_ACTION;
    payload.comment = `Referred to Telecom with tasks:\n- ${data.telecomTasks.join("\n- ")}\n\n---\n${data.comment}`;
  } else if (data.etlTasks) {
    payload.assignedTeam = TEAMS.ETL;
    payload.status = INCIDENT_STATUS.PENDING_ETL;
    payload.comment = `Referred to ETL with tasks:\n- ${data.etlTasks.join("\n- ")}\n\n---\n${data.comment}`;
  }
  return payload;
}

export interface ResolutionInput { action: string; comment: string; rating?: number | null; closingReason?: string | null; /** The admin's own report, when the incident holds none yet. */ report?: ReportInput }

/** The body to PATCH for a resolution step, or null for an action that does not exist. */
export function resolutionPayload(data: ResolutionInput): IncidentPatchPayload | null {
  const payload: IncidentPatchPayload = { ...data };
  switch (data.action) {
    case RESOLUTION_ACTIONS.ACCEPT_CLOSE: payload.status = INCIDENT_STATUS.CLOSED; break;
    case RESOLUTION_ACTIONS.RE_OPEN: payload.status = INCIDENT_STATUS.PROCESSED; payload.rating = null; break;
    case RESOLUTION_ACTIONS.CLOSE: payload.status = INCIDENT_STATUS.CLOSED; break;
    case RESOLUTION_ACTIONS.RESOLVE: payload.status = INCIDENT_STATUS.RESOLVED; break;
    // the person who raised it: "it is solved" (Resolved, with stars) and "it is not solved" (the incident stays as it is; the words go to the admin), lib/requestor-answer.ts
    case RESOLUTION_ACTIONS.USER_RESOLVE: payload.status = INCIDENT_STATUS.RESOLVED; break;
    case RESOLUTION_ACTIONS.NOT_RESOLVED: break;
    // the admin says he has given the solution: his report is written, the status stays Processed and the caller answers (lib/solution-wait.ts)
    case RESOLUTION_ACTIONS.SOLUTION_GIVEN: break;
    default: return null;
  }
  return payload;
}

// ---------------------------------------------------------------- the resolution dialog

// The reasons and the rules of closing are lib/closing-rules.ts (kept there so the server and the screens read the same lists).
export { ADMIN_CLOSING_REASONS, USER_CLOSING_REASONS } from "@/lib/closing-rules";

export const closingReasonsFor = (context: string): readonly string[] =>
  context === DIALOG_CONTEXTS.USER_CLOSE ? USER_CLOSING_REASONS : context === DIALOG_CONTEXTS.ADMIN_CLOSE_UNANSWERED ? [NO_RESPONSE_REASON] : ADMIN_CLOSING_REASONS;

/** The two admin contexts of the final step: "Solution given" (the caller answers next) and, once the caller stayed silent, "Resolve". Both also offer Close. */
export const isAdminContext = (context: string): boolean => context === DIALOG_CONTEXTS.ADMIN_RESOLVE_CLOSE || context === DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN;

export function resolutionTitle(context: string): string {
  if (context === DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN) return "Solution given";
  if (context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION) return "Resolution Feedback";
  if (context === DIALOG_CONTEXTS.USER_CLOSE || context === DIALOG_CONTEXTS.ADMIN_CLOSE_UNANSWERED) return "Close Incident";
  return "Finalize Incident";
}

/** The action the dialog starts on: a closing (by the requestor, or by the admin after the waiting period) starts on "close", everyone else on "resolve". */
export const initialResolutionAction = (context: string): string => (context === DIALOG_CONTEXTS.USER_CLOSE || context === DIALOG_CONTEXTS.ADMIN_CLOSE_UNANSWERED ? RESOLUTION_ACTIONS.CLOSE : context === DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN ? RESOLUTION_ACTIONS.SOLUTION_GIVEN : RESOLUTION_ACTIONS.RESOLVE);

/** "Confirm" stays disabled until there is a comment (the solution given has none: its report says it), and a reason when closing. */
export function resolutionConfirmDisabled(p: { action: string; context: string; comment: string; closingReason: string }): boolean {
  if (p.action === RESOLUTION_ACTIONS.SOLUTION_GIVEN) return false;
  return !p.comment.trim() || (p.action === RESOLUTION_ACTIONS.CLOSE && !p.closingReason) || (p.context === DIALOG_CONTEXTS.USER_CLOSE && !p.closingReason);
}

/** Does the dialog ask for a star rating? Only when the requestor confirms: only the person who raised the incident rates it (the admin's Resolve carries no stars). */
export const asksForRating = (_action: string, context: string): boolean => context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION;

// ---------------------------------------------------------------- an audit comment: "system part", a line "---", "person's part"

export const COMMENT_SEPARATOR = "\n---\n";

export function splitComment(full: string): { system: string | null; user: string } {
  if (!full) return { system: null, user: "" };
  if (!full.includes(COMMENT_SEPARATOR)) return { system: null, user: full };
  const parts = full.split(COMMENT_SEPARATOR);
  return { system: parts[0], user: parts.slice(1).join(COMMENT_SEPARATOR) };
}

/** The comment after the person has edited their part; the system part, when there is one, is kept as it was. */
export function joinComment(original: string, editedUserPart: string): string {
  const { system } = splitComment(original);
  return system ? `${system}${COMMENT_SEPARATOR}${editedUserPart}` : editedUserPart;
}
