// lib/requestor-answer.test.ts: the three answers of the person who raised an incident (lib/requestor-answer.ts) and the rules around them.
import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_WORDS, REQUESTOR_ACTIONS, answerInput, answerProblem, lastAnswerIsNotResolved, requestorAnswerProblem, resetStands, supportHasActed, waitingForSupport } from "./requestor-answer";
import { resolutionPayload } from "./incident-update";
import { updateProblem } from "./incident-update-rules";
import { resolvedByRequestor, actionLabel } from "./closing-rules";
import { viewerFlags, formHoldNote } from "./incident-view-rules";

test("each answer needs words; Resolved needs 1 to 5 stars; Close needs a reason from the list", () => {
  assert.notEqual(answerProblem("resolved", { comment: "", rating: 3 }), null);
  assert.notEqual(answerProblem("resolved", { comment: "works", rating: 3 }), null, "one word is not enough");
  assert.equal(answerProblem("resolved", { comment: "it works now", rating: 3 }), null);
  assert.notEqual(answerProblem("resolved", { comment: "it works now", rating: 0 }), null);
  assert.notEqual(answerProblem("resolved", { comment: "it works now", rating: 6 }), null);
  assert.notEqual(answerProblem("resolved", { comment: "it works now", rating: 2.5 }), null);
  assert.equal(answerProblem("not_resolved", { comment: "password does not work" }), null);
  assert.notEqual(answerProblem("close", { comment: "not needed now" }), null, "a reason is chosen too");
  assert.notEqual(answerProblem("close", { comment: "not needed now", closingReason: "Out of Scope" }), null, "an admin's reason is not the person's");
  assert.equal(answerProblem("close", { comment: "not needed now", closingReason: "This is no longer a priority" }), null);
});

test("what is sent: Resolved goes to Resolved with the stars, Not resolved changes no status, Close closes with the reason", () => {
  assert.deepEqual(resolutionPayload(answerInput("resolved", { comment: " it works now ", rating: 5 })), { action: "user_resolve", comment: "it works now", rating: 5, status: "Resolved" });
  const not = resolutionPayload(answerInput("not_resolved", { comment: "does not work" }));
  assert.equal(not?.action, "not_resolved");
  assert.equal(not?.status, undefined);
  assert.deepEqual(resolutionPayload(answerInput("close", { comment: "no need now", closingReason: "This is no longer a priority" })), { action: "close", comment: "no need now", closingReason: "This is no longer a priority", status: "Closed" });
});

test("the Close dialog says plainly that closing is not resolved; the other two do not", () => {
  assert.match(ANSWER_WORDS.close.difference ?? "", /NOT the same as resolved/);
  assert.match(ANSWER_WORDS.close.difference ?? "", /press Resolved/);
  assert.equal(ANSWER_WORDS.resolved.difference, undefined);
});

test("the server: only the known actions come from the person; each is checked against the incident's state", () => {
  assert.equal(requestorAnswerProblem("Processed", { action: "Password Reset", comment: "x" }) !== null, true, "no made-up audit lines");
  assert.equal(requestorAnswerProblem("Processed", { comment: "a plain comment" }), null);
  const solved = { action: "user_resolve", status: "Resolved", rating: 4, comment: "it works now" };
  assert.equal(requestorAnswerProblem("Processed", solved), null);
  assert.notEqual(requestorAnswerProblem("New", solved), null);
  assert.notEqual(requestorAnswerProblem("Processed", { ...solved, rating: undefined }), null);
  assert.notEqual(requestorAnswerProblem("Processed", { ...solved, status: undefined }), null);
  assert.notEqual(requestorAnswerProblem("Processed", { status: "Resolved", comment: "it works now", rating: 4 }), null, "Resolved without its action");
  assert.equal(requestorAnswerProblem("Processed", { action: "not_resolved", comment: "does not work" }), null);
  assert.notEqual(requestorAnswerProblem("Processed", { action: "not_resolved", comment: "does not work", status: "Processed" }), null);
  assert.notEqual(requestorAnswerProblem("Resolved", { action: "not_resolved", comment: "does not work" }), null);
  for (const a of REQUESTOR_ACTIONS) assert.equal(typeof a, "string");
});

test("updateProblem: the person's Resolved needs no report; an admin's Resolved still does", () => {
  const body = { action: "user_resolve", status: "Resolved", rating: 4, comment: "it works now" };
  const reset = [{ action: "Password Reset", comment: "ID : D1 ; New Password : x" }];
  assert.equal(updateProblem({ role: "standard", status: "Processed", trail: reset, body, asRequestor: true }), null);
  assert.notEqual(updateProblem({ role: "standard", status: "Processed", trail: [], body, asRequestor: true }), null, "no solution given yet");
  assert.notEqual(updateProblem({ role: "admin", status: "Processed", trail: [], body: { status: "Resolved", comment: "done" } }), null, "no report on file");
  assert.notEqual(updateProblem({ role: "standard", status: "Processed", trail: reset, body: { ...body, rating: undefined }, asRequestor: true }), null);
});

const entry = (action: string, rating?: number | null) => ({ action, rating: rating ?? null });

test("an incident the person resolved themselves (stars on the last Resolved) is told apart from the admin's Resolved", () => {
  assert.equal(resolvedByRequestor([entry("Action Taken"), entry("Resolved", 4)]), true);
  assert.equal(resolvedByRequestor([entry("Action Taken"), entry("Resolved")]), false);
  assert.equal(resolvedByRequestor([entry("Resolved", 4), entry("re_open"), entry("Resolved")]), false, "the last one counts");
  assert.equal(resolvedByRequestor([]), false);
});

test("a password reset stands until the person says it did not work; then the Reset button comes back", () => {
  assert.equal(resetStands([entry("Action Taken"), entry("SAP Password Reset")]), true);
  assert.equal(resetStands([entry("Action Taken"), entry("SAP Password Reset"), entry("not_resolved")]), false);
  assert.equal(resetStands([entry("SAP Password Reset"), entry("not_resolved"), entry("SAP Password Reset")]), true, "reset again: it stands again");
  assert.equal(resetStands([entry("Action Taken")]), false);
});

test("the form waits for the support team after the person's re-open or 'not solved', and opens when the team has answered", () => {
  assert.equal(waitingForSupport([entry("Action Taken"), entry("not_resolved")]), true);
  assert.equal(waitingForSupport([entry("re_open")]), true);
  assert.equal(waitingForSupport([entry("not_resolved"), entry("Action Taken")]), false);
  assert.equal(lastAnswerIsNotResolved([entry("not_resolved")]), true);
  assert.equal(lastAnswerIsNotResolved([entry("not_resolved"), entry("SAP Password Reset")]), false);
  assert.equal(actionLabel("not_resolved"), "Not resolved");
});

test("support has acted when a reset or a solved report is on the trail", () => {
  assert.equal(supportHasActed([entry("Action Taken")]), false);
  assert.equal(supportHasActed([entry("SAP Password Reset")]), true);
  assert.equal(supportHasActed([entry("Password Reset")]), true);
  assert.equal(supportHasActed([entry("Report: Solved")]), true);
});

// ---- the page's flags
const raiser = { role: "standard", ticketNo: "111111" };
const incident = (status: string, trail: { action: string; rating?: number | null }[]) => ({
  id: "1", status, incidentType: { id: "1", name: "SAP PASSWORD/AUTHENTICATION" }, requestor: { ticketNo: "111111", name: "A B" }, auditTrail: trail.map((e, i) => ({ id: String(i), timestamp: new Date(2026, 11, 17, 10, i).toISOString(), author: "x", comment: "c", incidentId: "1", ...e })),
}) as never;

test("flags: a Resolved incident the person resolved needs no confirmation; the admin's Resolved still does", () => {
  const mine = viewerFlags(raiser, incident("Resolved", [entry("Resolved", 5)]));
  assert.equal(mine.resolvedByYou, true);
  assert.equal(mine.canUserConfirm, false);
  const admins = viewerFlags(raiser, incident("Resolved", [entry("Resolved")]));
  assert.equal(admins.resolvedByYou, false);
  assert.equal(admins.canUserConfirm, true);
});

test("flags: after 'not solved' the admin gets the Reset button back and the person's form waits with its own words", () => {
  const sap = [entry("Action Taken"), entry("SAP Password Reset")];
  assert.equal(viewerFlags({ role: "admin", ticketNo: "999999" }, incident("Processed", sap)).showSapResetButton, false);
  const back = incident("Processed", [...sap, entry("not_resolved")]);
  assert.equal(viewerFlags({ role: "admin", ticketNo: "999999" }, back).showSapResetButton, true);
  assert.match(formHoldNote("requestor", back, true) ?? "", /not solved/);
});
