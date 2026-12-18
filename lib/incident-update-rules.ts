// lib/incident-update-rules.ts
//
// THE WORDING RULES THE SERVER APPLIES TO AN UPDATE of an incident (the owner, 2026-12-12; lib/field-report.ts holds the rules themselves and explains why). lib/incident-access.ts says WHO may change an incident; this says WHAT may be written:
//   - the two report actions are written only through a report (a client cannot type "Report: Solved" as its own action);
//   - a report must be complete (the issue, the outcome, the details);
//   - the admin's first reply on a New incident says what was understood and what will be done;
//   - Resolved needs a complete "solved" report in the incident (or one sent with the step), and only from Processed;
//   - a plain comment that says nothing but "solved" is refused;
//   - no referral without concrete troubleshooting (lib/troubleshooting.ts): the admin's referral to Telecom / ETL / a vendor is refused until the incident holds a complete self-check of the person or the admin's own phone record; that record must be complete;
//   - closing is only while the incident is Processed and needs a reason from the list for that person (lib/closing-rules.ts); Resolved is a separate ending, nobody accepts-and-closes it; re-opening needs the reason in words.
// Pure: the route passes the role, the incident's status and trail and the body. The answer is the message to show, or null when the update may go on.

import { AUDIT_ACTIONS, INCIDENT_STATUS, RESOLUTION_ACTIONS, TEAMS, USER_ROLES } from "./constants";
import { referralProblem as spAdminProblem, systemTypeProblem } from "./sp-admin-referral";
import { allowedClosingReasons } from "./closing-rules";
import { adminRecordProblem, checklistOf, referralProblem, type AdminRecord, type ReferralKind, type TroubleshootTarget } from "./troubleshooting";
import { requestorAnswerProblem } from "./requestor-answer";
import { BARE_SOLVED_MESSAGE, firstReplyProblem, isBareSolvedComment, reportProblem, resolveProblem, type ReportInput, type TrailEntryLike } from "./field-report";

export function updateProblem(p: { role?: string; status: string; trail?: readonly TrailEntryLike[] | null; body: Record<string, unknown>; /** the person is the one who raised the incident (or it was raised for them) */ asRequestor?: boolean; /** the incident itself: its type, description and trail (for the troubleshooting rules) */ incident?: (TroubleshootTarget & { assignedTeam?: string | null }) | null }): string | null {
  const { role, status, trail, body } = p;
  const isAdmin = role === USER_ROLES.ADMIN || role === USER_ROLES.SYS_ADMIN;
  const action = typeof body.action === "string" ? body.action.trim() : "";
  const comment = typeof body.comment === "string" ? body.comment : "";
  const report = body.report as Partial<ReportInput> | undefined;

  // the person who raised it sends only the actions of lib/requestor-answer.ts, each with what it needs (the stars, the words)
  if (!isAdmin && p.asRequestor) {
    const bad = requestorAnswerProblem(status, body, trail);
    if (bad) return bad;
  }

  if (/^report/i.test(action)) return "That action can only be written through the report form.";
  if (action === AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING || action === AUDIT_ACTIONS.REFERRED_TO_VENDOR || action === AUDIT_ACTIONS.REFERRED_TO_SP_ADMIN) return "That action can only be written through its own form.";

  // handing a general incident to the SP Admin (lib/sp-admin-referral.ts): its own request, with a reason; the team cannot be set to SP Admin any other way, and an admin does not move an incident to a System type
  if (body.referToSpAdmin !== undefined && body.referToSpAdmin !== null) {
    if (p.incident) {
      const bad = spAdminProblem({ role, incident: { status, assignedTeam: p.incident.assignedTeam, incidentType: p.incident.incidentType, auditTrail: trail }, reason: comment });
      if (bad) return bad;
    }
  } else if (body.assignedTeam === TEAMS.SP_ADMIN) {
    return "An incident is handed to the SP Admin only with Refer to SP Admin.";
  }
  const typeBad = systemTypeProblem(role, body.newType);
  if (typeBad) return typeBad;

  // no referral without concrete troubleshooting (lib/troubleshooting.ts)
  const record = body.troubleshooting as Partial<AdminRecord> | undefined;
  const vendor = typeof body.referToVendor === "string" ? (body.referToVendor as ReferralKind) : undefined;
  if (record !== undefined && record !== null) {
    if (!isAdmin) return "Only the admin records the troubleshooting.";
    if (status !== INCIDENT_STATUS.PROCESSED) return "The troubleshooting is recorded once the call has been accepted (the first reply).";
    if (!checklistOf(p.incident?.incidentType?.name)) return "This type of incident has no troubleshooting record.";
    const bad = adminRecordProblem(record, p.incident?.incidentType?.name);
    if (bad) return bad;
  }
  if (vendor !== undefined) {
    if (!isAdmin) return "Only the admin can refer a job to a vendor.";
    if (status !== INCIDENT_STATUS.PROCESSED) return "A job is referred to a vendor once the call has been accepted (the first reply).";
    if (vendor !== "network_vendor" && vendor !== "biometric_vendor") return "Choose the vendor.";
    if (p.incident) {
      const bad = referralProblem(p.incident, vendor);
      if (bad) return bad;
    }
  }
  if (isAdmin && p.incident) {
    const to: ReferralKind | null = body.telecomTasks ? "telecom" : body.etlTasks ? "etl" : null;
    if (to) {
      const bad = referralProblem(p.incident, to);
      if (bad) return bad;
    }
  }
  if (report !== undefined && report !== null) {
    const bad = reportProblem(report);
    if (bad) return bad;
  }
  if (isAdmin && status === INCIDENT_STATUS.NEW && action !== "UNLOCK_TYPE") {
    const bad = firstReplyProblem(comment);
    if (bad) return bad;
  }
  // the admin's own "Solution given" (lib/solution-wait.ts): his report of the issue found and the solution provided, nothing else; the incident stays Processed and the caller answers
  if (action === RESOLUTION_ACTIONS.SOLUTION_GIVEN) {
    if (!isAdmin) return "Only the admin gives the solution.";
    if (status !== INCIDENT_STATUS.PROCESSED) return "The solution is given on an incident that has been accepted and is still open.";
    if (body.status !== undefined && body.status !== null) return "Giving the solution does not change the status: the caller answers it.";
    if (!report || report.outcome !== "solved") return "Write the issue found and the solution provided.";
  }
  // closing: only while the incident is being worked on, with a reason from the list for this person (Resolved and Closed are two endings: lib/closing-rules.ts)
  if (body.status === INCIDENT_STATUS.CLOSED) {
    if (status !== INCIDENT_STATUS.PROCESSED) return "Only an incident that is being worked on can be closed.";
    const reasons = allowedClosingReasons(isAdmin && !p.asRequestor ? "admin" : "requestor", status);
    const reason = typeof body.closingReason === "string" ? body.closingReason : "";
    if (!reasons.includes(reason)) return "Choose a reason for closing the incident.";
    return comment.trim() ? null : "Write a comment for the closing.";
  }
  // re-opening: say why, in words
  if (body.status === INCIDENT_STATUS.PROCESSED && (status === INCIDENT_STATUS.RESOLVED || status === INCIDENT_STATUS.CLOSED)) {
    return comment.trim().split(/\s+/).filter(Boolean).length >= 2 ? null : "Tell us in a few words why you are re-opening the incident.";
  }
  if (body.status === INCIDENT_STATUS.RESOLVED) {
    // the person who raised it says it is solved: stars and words, no report needed (checked above)
    if (!isAdmin && p.asRequestor) return null;
    if (status !== INCIDENT_STATUS.PROCESSED) return "Only an incident that has been accepted and is with C&IT can be resolved.";
    return resolveProblem(trail, report ?? null);
  }
  const plain = !report && !body.status && !body.telecomTasks && !body.etlTasks && role !== USER_ROLES.STANDARD;
  if (plain && action !== "UNLOCK_TYPE" && action !== AUDIT_ACTIONS.EDIT_COMMENT && action !== RESOLUTION_ACTIONS.RE_OPEN && comment && isBareSolvedComment(comment)) return BARE_SOLVED_MESSAGE;
  return null;
}
