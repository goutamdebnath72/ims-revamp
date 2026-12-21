// lib/solution-wait.test.ts: the admin gives the solution, the caller answers first (lib/solution-wait.ts) and what follows from it.
import test from "node:test";
import assert from "node:assert/strict";
import { SOLUTION_WAIT_DAYS, callerAnswerDue, callerSilent, solutionStands, waitingForCaller } from "./solution-wait";
import { requestorAnswerProblem, resetStands } from "./requestor-answer";
import { updateProblem } from "./incident-update-rules";
import { resolutionPayload } from "./incident-update";
import { formDisabled, formHoldNote, viewerFlags } from "./incident-view-rules";
import { canUpdateIncident } from "./incident-access";
import type { IncidentDTO } from "./types";

const DAY = 24 * 60 * 60 * 1000;
// A moment before the real clock: formHoldNote reads the real clock, so a fixed date made this test fail once the days after it had passed (it did on 2026-12-21).
const T0 = new Date(Date.now() - 3600_000);
const at = (days: number) => new Date(+T0 + days * DAY).toISOString();
const e = (action: string, days = 0, comment = "") => ({ action, comment, timestamp: at(days) });
const REPORT = "Issue found: cable cut near the switch\nOutcome: solved\nDetails: replaced the cable and tested the port";
const reportEntry = (days = 0) => e("Report: Solved", days, "Issue found: cable cut near the switch\n\nSolution provided: replaced the cable and tested the port");
const reset = (days = 0) => e("Password Reset", days, "ID : D1 ; New Password : x");

test("a password reset, or a complete solved report, is a solution; a first reply or a comment is not", () => {
  assert.equal(solutionStands([e("Action Taken")]), false);
  assert.equal(solutionStands([e("Action Taken"), reset(1)]), true);
  assert.equal(solutionStands([e("Action Taken"), e("SAP Password Reset", 1)]), true);
  assert.equal(solutionStands([e("Action Taken"), e("Report: Not Solved", 1, "Issue found: x\n\nWhy no solution: y")]), false);
  assert.equal(solutionStands([]), false);
  assert.equal(solutionStands(null), false);
  void REPORT;
});

test("the caller's Not resolved, or a re-opening, starts a new round: the old solution no longer stands", () => {
  assert.equal(solutionStands([reset(1), e("not_resolved", 2)]), false);
  assert.equal(solutionStands([reset(1), e("not_resolved", 2), reset(3)]), true, "a new solution after it stands again");
  assert.equal(solutionStands([reset(1), e("Resolved", 2), e("re_open", 3)]), false);
  assert.equal(resetStands([reset(1), e("re_open", 3)]), false, "after a re-opening the Reset button is back");
});

test("the caller has the first word for 3 days; then the admin may resolve; before the solution nothing waits", () => {
  assert.equal(SOLUTION_WAIT_DAYS, 3);
  const trail = [e("Action Taken"), reset(1)];
  assert.equal(callerAnswerDue(trail), +new Date(at(4)));
  const incident = { status: "Processed", auditTrail: trail };
  assert.equal(waitingForCaller(incident, new Date(at(2))), true);
  assert.equal(callerSilent(incident, new Date(at(2))), false);
  assert.equal(waitingForCaller(incident, new Date(at(4.01))), false);
  assert.equal(callerSilent(incident, new Date(at(4.01))), true);
  assert.equal(waitingForCaller({ status: "Processed", auditTrail: [e("Action Taken")] }, T0), false, "no solution yet");
  assert.equal(waitingForCaller({ status: "Resolved", auditTrail: trail }, new Date(at(2))), false, "only a Processed incident waits");
  assert.equal(waitingForCaller({ status: "Processed", auditTrail: [e("Action Taken"), reset(1), e("not_resolved", 2)] }, new Date(at(2.5))), false, "not solved: the admin acts again");
});

test("the server: the caller answers a solution only after the admin has given one", () => {
  const body = { action: "user_resolve", status: "Resolved", rating: 5, comment: "it works now" };
  assert.match(String(requestorAnswerProblem("Processed", body, [e("Action Taken")])), /not given the solution/);
  assert.equal(requestorAnswerProblem("Processed", body, [e("Action Taken"), reset(1)]), null);
  const not = { action: "not_resolved", comment: "does not work" };
  assert.match(String(requestorAnswerProblem("Processed", not, [e("Action Taken")])), /not given the solution/);
  assert.equal(requestorAnswerProblem("Processed", not, [reset(1)]), null);
  assert.notEqual(requestorAnswerProblem("Processed", not, [reset(1), e("not_resolved", 2)]), null, "the solution of the old round does not stand: nothing new to answer");
});

test("the admin's own Solution given: a solved report, nothing else, no status change", () => {
  const report = { issueFound: "cable cut near the switch", outcome: "solved" as const, details: "replaced the cable and tested the port" };
  const body = { action: "solution_given", report };
  assert.equal(updateProblem({ role: "admin", status: "Processed", trail: [], body }), null);
  assert.notEqual(updateProblem({ role: "admin", status: "Processed", trail: [], body: { action: "solution_given" } }), null, "no report");
  assert.notEqual(updateProblem({ role: "admin", status: "Processed", trail: [], body: { action: "solution_given", report: { ...report, outcome: "not_solved" } } }), null);
  assert.notEqual(updateProblem({ role: "admin", status: "Processed", trail: [], body: { ...body, status: "Resolved" } }), null, "it never changes the status");
  assert.notEqual(updateProblem({ role: "admin", status: "New", trail: [], body }), null);
  assert.notEqual(updateProblem({ role: "telecom_user", status: "Processed", trail: [], body }), null, "only an admin");
  const payload = resolutionPayload({ action: "solution_given", comment: "", report });
  assert.equal(payload?.status, undefined);
  assert.deepEqual(payload?.report, report);
});

const inc = (trail: ReturnType<typeof e>[], over: Partial<IncidentDTO> = {}): IncidentDTO => ({
  id: "I1", shiftDate: "", jobTitle: "t", description: "d", priority: "High", status: "Processed", reportedOn: "", assignedTeam: "C&IT", incidentTypeId: "1", requestorId: "2",
  incidentType: { id: "1", name: "ESS PASSWORD" }, requestor: { id: "2", role: "standard", name: "R", ticketNo: "111111" },
  auditTrail: trail.map((t, i) => ({ id: String(i), author: "x", isEdited: false, incidentId: "I1", ...t })), ...over,
} as IncidentDTO);
const admin = { role: "admin", ticketNo: "999999", department: null };
const raiser = { role: "standard", ticketNo: "111111", department: null };

test("the screens: the three answers only after the solution; the admin's form off while the caller answers, on again after Not resolved or the days", () => {
  const given = inc([e("Action Taken"), reset(1)]);
  const now = new Date(at(2));
  assert.equal(viewerFlags(raiser, given, false, now).canUserAnswer, true);
  assert.equal(viewerFlags(raiser, inc([e("Action Taken")]), false, now).canUserAnswer, false, "before the solution: the comment box and Close only");
  assert.equal(viewerFlags(admin, given, false, now).canUserAnswer, false);
  const flagsAdmin = viewerFlags(admin, given, false, now);
  assert.equal(formDisabled(flagsAdmin, given, now), true);
  assert.match(String(formHoldNote("admin", given, true)), /You have given the solution/);
  assert.equal(formDisabled(viewerFlags(admin, inc([e("Action Taken")]), false, now), inc([e("Action Taken")]), now), false);
  const notSolved = inc([e("Action Taken"), reset(1), e("not_resolved", 2)]);
  assert.equal(formDisabled(viewerFlags(admin, notSolved, false, now), notSolved, now), false);
  assert.equal(viewerFlags(admin, notSolved, false, now).showResetButton, true, "Reset is back");
  const later = new Date(at(5));
  assert.equal(formDisabled(viewerFlags(admin, given, false, later), given, later), false);
  assert.equal(viewerFlags(admin, given, false, later).callerSilent, true);
  assert.equal(viewerFlags(admin, given, false, now).callerSilent, false);
});

test("the server holds the admin's form too, and opens it for the caller's Not resolved, a re-opening and the days passing", () => {
  const admin1 = { role: "admin", ticketNo: "100001", name: "A" };
  const given = { id: "I1", status: "Processed", assignedTeam: "C&IT", incidentType: { name: "ESS PASSWORD" }, requestor: { ticketNo: "200001" }, auditTrail: [e("Action Taken"), reset(1)] };
  const during = new Date(at(2));
  const refused = canUpdateIncident(admin1, given, { comment: "any word" }, during);
  assert.equal(refused.ok, false);
  assert.equal(canUpdateIncident(admin1, given, { status: "Closed", closingReason: "User Unresponsive", comment: "x y" }, during).ok, false, "not even a closing");
  assert.equal(canUpdateIncident(admin1, given, { comment: "any word" }, new Date(at(5))).ok, true, "the days passed");
  assert.equal(canUpdateIncident(admin1, { ...given, auditTrail: [...given.auditTrail, e("not_resolved", 2)] }, { comment: "checking" }, during).ok, true);
  assert.equal(canUpdateIncident(admin1, { ...given, auditTrail: [e("Action Taken")] }, { comment: "working on it" }, during).ok, true, "no solution yet");
  // the caller himself, though, still answers
  const caller = { role: "standard", ticketNo: "200001", name: "C" };
  assert.equal(canUpdateIncident(caller, given, { action: "not_resolved", comment: "does not work" }, during).ok, true);
});
