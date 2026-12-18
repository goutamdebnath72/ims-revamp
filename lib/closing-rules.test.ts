// Run: node --import ./lib/test-alias.mjs --test lib/closing-rules.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { actionLabel, adminCloseProblem, allowedClosingReasons, endedAt, reopenDeadline, reopenProblem, resolvedByRequestor } from "./closing-rules";

const day = (d: number) => new Date(Date.UTC(2026, 11, 1) + d * 86400000);
const e = (action: string, d: number, rating?: number | null) => ({ action, timestamp: day(d).toISOString(), rating });

test("an admin closes a Processed incident directly, never a New, a referred, a Resolved or a Closed one", () => {
  assert.equal(adminCloseProblem({ status: "Processed" }), null);
  assert.ok(adminCloseProblem({ status: "New" }));
  assert.ok(adminCloseProblem({ status: "Pending Telecom Action" }));
  assert.ok(adminCloseProblem({ status: "Pending ETL Action" }));
  assert.match(adminCloseProblem({ status: "Resolved" }) ?? "", /already resolved/);
  assert.match(adminCloseProblem({ status: "Closed" }) ?? "", /already closed/);
});

test("the ending is dated by the newest Resolved or Closed entry; the later one wins after a re-open", () => {
  assert.equal(endedAt([e("Resolved", 0), e("re_open", 2), e("Resolved", 5)]), day(5).getTime());
  assert.equal(endedAt([e("Resolved", 0), e("Closed", 3)]), day(3).getTime());
  assert.equal(endedAt([e("Action Taken", 1)]), day(1).getTime(), "no ending entry: from the newest entry");
});

test("an ended incident (Resolved or Closed) can be re-opened for fifteen days, then not", () => {
  const trail = [e("Action Taken", 0), e("Resolved", 3)];
  assert.equal(reopenDeadline(trail), day(18).getTime());
  for (const status of ["Resolved", "Closed"]) {
    assert.equal(reopenProblem({ status, auditTrail: trail }, day(10)), null);
    assert.equal(reopenProblem({ status, auditTrail: trail }, day(18)), null);
    assert.match(reopenProblem({ status, auditTrail: trail }, day(19)) ?? "", /15 days .* are over/);
  }
  assert.ok(reopenProblem({ status: "Processed", auditTrail: trail }, day(5)));
});

test("who resolved it: the last Resolved entry carries stars only when the person who raised it resolved it", () => {
  assert.equal(resolvedByRequestor([e("Resolved", 1, 5)]), true);
  assert.equal(resolvedByRequestor([e("Resolved", 1)]), false);
  assert.equal(resolvedByRequestor([e("Resolved", 1, 5), e("re_open", 2), e("Resolved", 4)]), false);
});

test("the reasons for closing, by role and state: only a Processed incident is closed", () => {
  assert.ok(allowedClosingReasons("admin", "Processed").includes("Beyond the Scope of C&IT"));
  assert.ok(allowedClosingReasons("requestor", "Processed").includes("Other"));
  assert.ok(!allowedClosingReasons("requestor", "Processed").includes("Beyond the Scope of C&IT"), "the person who raised the incident never gets the admin's reasons");
  assert.equal(allowedClosingReasons("admin", "Processed")[0], "Beyond the Scope of C&IT", "the most used reason comes first");
  for (const status of ["Resolved", "Closed", "New"]) assert.deepEqual([allowedClosingReasons("admin", status), allowedClosingReasons("requestor", status)], [[], []], status);
});

test("the stored re-open action is shown in words", () => {
  assert.equal(actionLabel("re_open"), "Re-opened");
  assert.equal(actionLabel("Resolved"), "Resolved");
  assert.equal(actionLabel("Referred to Vendor", "Referred to the Network vendor."), "Referred to Network AMC");
  assert.equal(actionLabel("Referred to Vendor", "Referred to the Network Team.\n\n---\nnote about the biometric room"), "Referred to Network AMC");
  assert.equal(actionLabel("Referred to Vendor", "Referred to the Biometric Team."), "Referred to Biometric AMC");
});
