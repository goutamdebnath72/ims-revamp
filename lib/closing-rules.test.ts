// Run: node --import ./lib/test-alias.mjs --test lib/closing-rules.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { actionLabel, adminCloseProblem, adminMayCloseFrom, allowedClosingReasons, closedAt, NO_RESPONSE_REASON, reopenClosedProblem, reopenDeadline, resolvedAt } from "./closing-rules";

const day = (d: number) => new Date(Date.UTC(2026, 11, 1) + d * 86400000);
const e = (action: string, d: number) => ({ action, timestamp: day(d).toISOString() });

test("the admin may close a Resolved incident only after seven days of the user's silence", () => {
  const trail = [e("Action Taken", 0), e("Resolved", 1)];
  const inc = { status: "Resolved", auditTrail: trail };
  assert.match(adminCloseProblem(inc, day(4)) ?? "", /can accept or re-open it until/);
  assert.match(adminCloseProblem(inc, day(8) /* exactly 7 days after: ok from here */) ?? "x", /^x$/);
  assert.equal(adminCloseProblem(inc, day(9)), null);
  assert.equal(adminMayCloseFrom(trail), day(8).getTime());
});

test("a later Resolved (after a re-open) restarts the waiting period", () => {
  const trail = [e("Resolved", 0), e("re_open", 2), e("Resolved", 5)];
  assert.equal(resolvedAt(trail), day(5).getTime());
  assert.ok(adminCloseProblem({ status: "Resolved", auditTrail: trail }, day(10)));
  assert.equal(adminCloseProblem({ status: "Resolved", auditTrail: trail }, day(13)), null);
});

test("an admin closes a Processed incident directly, never a New or a referred one", () => {
  assert.equal(adminCloseProblem({ status: "Processed" }), null);
  assert.ok(adminCloseProblem({ status: "New" }));
  assert.ok(adminCloseProblem({ status: "Pending Telecom Action" }));
  assert.ok(adminCloseProblem({ status: "Pending ETL Action" }));
  assert.ok(adminCloseProblem({ status: "Closed" }));
});

test("a closed incident can be re-opened for fifteen days, then not", () => {
  const trail = [e("Resolved", 0), e("Closed", 3)];
  assert.equal(closedAt(trail), day(3).getTime());
  assert.equal(reopenDeadline(trail), day(18).getTime());
  assert.equal(reopenClosedProblem({ status: "Closed", auditTrail: trail }, day(10)), null);
  assert.equal(reopenClosedProblem({ status: "Closed", auditTrail: trail }, day(18)), null);
  assert.match(reopenClosedProblem({ status: "Closed", auditTrail: trail }, day(19)) ?? "", /15 days .* are over/);
  assert.ok(reopenClosedProblem({ status: "Processed", auditTrail: trail }, day(5)));
});

test("the reasons for closing, by role and state", () => {
  assert.deepEqual(allowedClosingReasons("admin", "Resolved"), [NO_RESPONSE_REASON]);
  assert.ok(allowedClosingReasons("admin", "Processed").includes("Out of Scope"));
  assert.ok(allowedClosingReasons("requestor", "Processed").includes("Other"));
  assert.deepEqual(allowedClosingReasons("requestor", "Resolved"), []);
});

test("the stored re-open action is shown in words", () => {
  assert.equal(actionLabel("re_open"), "Re-opened");
  assert.equal(actionLabel("Resolved"), "Resolved");
});
