// lib/incident-update.test.ts
// What is sent when someone acts on an incident, and the dialogs' words (lib/incident-update.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { asksForRating, buildUpdatePayload, closingReasonsFor, initialResolutionAction, joinComment, resolutionConfirmDisabled, resolutionPayload, resolutionTitle, splitComment } from "./incident-update";

test("an update with nothing in it is not sent; a New incident becomes Processed with its first answer", () => {
  assert.equal(buildUpdatePayload({ status: "Processed" }, {}), null);
  assert.equal(buildUpdatePayload({ status: "Processed" }, { comment: "" }), null);
  assert.equal(buildUpdatePayload({ status: "New" }, { comment: "on it" })?.status, "Processed");
  assert.equal(buildUpdatePayload({ status: "Processed" }, { comment: "on it" })?.status, undefined);
  assert.ok(buildUpdatePayload({ status: "Processed" }, { action: "UNLOCK_TYPE" }), "unlocking the type needs no comment");
  assert.ok(buildUpdatePayload({ status: "Processed" }, { newType: "NETWORK" }), "a type change needs no comment");
});

test("a referral names the team, sets the pending status and puts the tasks before the comment", () => {
  const t = buildUpdatePayload({ status: "Processed" }, { telecomTasks: ["Modem issue", "I/O Box issue"], comment: "please check" })!;
  assert.equal(t.assignedTeam, "Telecom");
  assert.equal(t.status, "Pending Telecom Action");
  assert.equal(t.comment, "Referred to Telecom with tasks:\n- Modem issue\n- I/O Box issue\n\n---\nplease check");
  const e = buildUpdatePayload({ status: "Processed" }, { etlTasks: ["Hardware Issue"], comment: "x" })!;
  assert.deepEqual([e.assignedTeam, e.status], ["ETL", "Pending ETL Action"]);
});

test("resolution steps set the status; re-open also clears the rating; an unknown action sends nothing", () => {
  assert.equal(resolutionPayload({ action: "resolve", comment: "c", rating: 4 })?.status, "Resolved");
  assert.equal(resolutionPayload({ action: "close", comment: "c", closingReason: "Out of Scope" })?.status, "Closed");
  assert.equal(resolutionPayload({ action: "accept_close", comment: "c", rating: 5 })?.status, "Closed");
  const r = resolutionPayload({ action: "re_open", comment: "c", rating: 3 })!;
  assert.deepEqual([r.status, r.rating], ["Processed", null]);
  assert.equal(resolutionPayload({ action: "explode", comment: "c" }), null);
});

test("the dialog: title, closing reasons, starting action, when confirm is disabled, when a rating is asked", () => {
  assert.equal(resolutionTitle("user_confirm_resolution"), "Resolution Feedback");
  assert.equal(resolutionTitle("user_close"), "Close Incident");
  assert.equal(resolutionTitle("admin_resolve_close"), "Finalize Incident");
  assert.ok(closingReasonsFor("user_close").includes("Other"));
  assert.ok(closingReasonsFor("admin_resolve_close").includes("Duplicate Incident"));
  assert.equal(initialResolutionAction("user_close"), "close");
  assert.equal(initialResolutionAction("admin_close_unanswered"), "close");
  assert.deepEqual(closingReasonsFor("admin_close_unanswered"), ["No response from the user after resolution"]);
  assert.equal(initialResolutionAction("admin_resolve_close"), "resolve");
  assert.equal(resolutionConfirmDisabled({ action: "resolve", context: "admin_resolve_close", comment: " ", closingReason: "" }), true);
  assert.equal(resolutionConfirmDisabled({ action: "resolve", context: "admin_resolve_close", comment: "ok", closingReason: "" }), false);
  assert.equal(resolutionConfirmDisabled({ action: "close", context: "admin_resolve_close", comment: "ok", closingReason: "" }), true);
  assert.equal(resolutionConfirmDisabled({ action: "close", context: "user_close", comment: "ok", closingReason: "Other" }), false);
  assert.equal(asksForRating("resolve", "admin_resolve_close"), false, "only the requestor rates");
  assert.equal(asksForRating("close", "admin_resolve_close"), false);
  assert.equal(asksForRating("close", "user_confirm_resolution"), true);
});

test("an audit comment splits into the system part and the person's part, and joins back with the system part untouched", () => {
  assert.deepEqual(splitComment("plain"), { system: null, user: "plain" });
  assert.deepEqual(splitComment(""), { system: null, user: "" });
  assert.deepEqual(splitComment("Referred to ETL\n---\nmy words"), { system: "Referred to ETL", user: "my words" });
  assert.deepEqual(splitComment("a\n---\nb\n---\nc"), { system: "a", user: "b\n---\nc" });
  assert.equal(joinComment("Referred to ETL\n---\nold", "new"), "Referred to ETL\n---\nnew");
  assert.equal(joinComment("plain", "new"), "new");
});
