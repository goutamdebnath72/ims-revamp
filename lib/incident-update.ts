// lib/incident-update.ts
//
// WHAT IS SENT WHEN SOMEONE ACTS ON AN INCIDENT, and the words of its dialogs, as plain functions (tested by lib/incident-update.test.ts). Moved out of the page so that the page only shows and sends.
//   buildUpdatePayload   a comment, a change of type or priority, a referral to Telecom or ETL
//   resolutionPayload    resolve, close, accept and close, re-open
//   the closing reasons, the dialog title, when "confirm" stays disabled
//   splitComment / joinComment   an audit comment is "system part --- person's part"; only the person's part is edited
import { DIALOG_CONTEXTS, INCIDENT_STATUS, RESOLUTION_ACTIONS, TEAMS } from "@/lib/constants";
import type { IncidentDTO } from "@/lib/types";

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

export interface ResolutionInput { action: string; comment: string; rating?: number | null; closingReason?: string | null }

/** The body to PATCH for a resolution step, or null for an action that does not exist. */
export function resolutionPayload(data: ResolutionInput): IncidentPatchPayload | null {
  const payload: IncidentPatchPayload = { ...data };
  switch (data.action) {
    case RESOLUTION_ACTIONS.ACCEPT_CLOSE: payload.status = INCIDENT_STATUS.CLOSED; break;
    case RESOLUTION_ACTIONS.RE_OPEN: payload.status = INCIDENT_STATUS.PROCESSED; payload.rating = null; break;
    case RESOLUTION_ACTIONS.CLOSE: payload.status = INCIDENT_STATUS.CLOSED; break;
    case RESOLUTION_ACTIONS.RESOLVE: payload.status = INCIDENT_STATUS.RESOLVED; break;
    default: return null;
  }
  return payload;
}

// ---------------------------------------------------------------- the resolution dialog

export const ADMIN_CLOSING_REASONS = ["Out of Scope", "User Unresponsive", "Referred to External Department", "Duplicate Incident", "Resolved by User"] as const;
export const USER_CLOSING_REASONS = ["Problem solved on its own", "I was able to fix the issue myself", "This is no longer a priority", "The issue is related to Hardware/OS", "Other"] as const;

export const closingReasonsFor = (context: string): readonly string[] => (context === DIALOG_CONTEXTS.USER_CLOSE ? USER_CLOSING_REASONS : ADMIN_CLOSING_REASONS);

export function resolutionTitle(context: string): string {
  if (context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION) return "Resolution Feedback";
  if (context === DIALOG_CONTEXTS.USER_CLOSE) return "Close Incident";
  return "Finalize Incident";
}

/** The action the dialog starts on: a requestor closing starts on "close", everyone else on "resolve". */
export const initialResolutionAction = (context: string): string => (context === DIALOG_CONTEXTS.USER_CLOSE ? RESOLUTION_ACTIONS.CLOSE : RESOLUTION_ACTIONS.RESOLVE);

/** "Confirm" stays disabled until there is a comment, and a reason when closing. */
export function resolutionConfirmDisabled(p: { action: string; context: string; comment: string; closingReason: string }): boolean {
  return !p.comment.trim() || (p.action === RESOLUTION_ACTIONS.CLOSE && !p.closingReason) || (p.context === DIALOG_CONTEXTS.USER_CLOSE && !p.closingReason);
}

/** Does the dialog ask for a star rating? When resolving, and always when the requestor confirms. */
export const asksForRating = (action: string, context: string): boolean => action === RESOLUTION_ACTIONS.RESOLVE || context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION;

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
