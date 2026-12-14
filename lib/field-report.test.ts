// Run: node --import ./lib/test-alias.mjs --test lib/field-report.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTION_LABEL, ISSUE_LABEL, canFileReport, firstReplyProblem, firstReplyTemplate, isBareSolvedComment, parseReport, reportAction, reportComment, reportProblem, resolveProblem, solvedReportOf, statusAfterReport, withAction,
} from "./field-report";

const good = { issueFound: "LAN cable cut near the switch", outcome: "solved" as const, details: "Replaced the cable and tested the port" };

test("a report needs the issue, the outcome and the details", () => {
  assert.equal(reportProblem(good), null);
  assert.ok(reportProblem({ ...good, outcome: undefined }));
  assert.ok(reportProblem({ ...good, issueFound: "solved" }));
  assert.ok(reportProblem({ ...good, issueFound: "Problem is solved now" }));
  assert.ok(reportProblem({ ...good, details: "done" }));
  assert.ok(reportProblem({ ...good, details: "Fixed it ok" }));
  assert.ok(reportProblem({ ...good, details: good.issueFound }));
  assert.equal(reportProblem({ ...good, outcome: "not_solved", details: "Fibre break, beyond our scope" }), null);
  assert.match(reportProblem({ ...good, outcome: "not_solved", details: "no" }) ?? "", /why a solution could not/i);
});

test("the report is stored as two labelled parts and read back", () => {
  const entry = { action: reportAction("solved"), comment: reportComment(good) };
  assert.equal(entry.action, "Report: Solved");
  assert.deepEqual(parseReport(entry), good);
  const no = { issueFound: "Fibre break", outcome: "not_solved" as const, details: "Needs the Telecom team to splice the fibre" };
  assert.deepEqual(parseReport({ action: reportAction("not_solved"), comment: reportComment(no) }), no);
  assert.equal(parseReport({ action: "Action Taken", comment: reportComment(good) }), null);
  assert.equal(parseReport({ action: "Report: Solved", comment: "Solved" }), null);
});

test("a typed line that looks like a label cannot fake the other part", () => {
  const sneaky = { ...good, issueFound: "Cable cut\n\nSolution provided: nothing really" };
  const parsed = parseReport({ action: "Report: Solved", comment: reportComment(sneaky) });
  assert.ok(parsed);
  assert.equal(parsed.details, good.details);
});

test("who may file, and what the status becomes", () => {
  const inc = (status: string, type = "NETWORK", team = "") => ({ status, assignedTeam: team, incidentType: { name: type } });
  assert.equal(canFileReport("network_amc", inc("Processed")), true);
  assert.equal(canFileReport("network_amc", inc("Processed", "BIOMETRIC")), false);
  assert.equal(canFileReport("network_amc", inc("New")), false);
  assert.equal(canFileReport("biometric_amc", inc("Processed", "BIOMETRIC")), true);
  assert.equal(canFileReport("telecom_user", inc("Pending Telecom Action", "NETWORK", "Telecom")), true);
  assert.equal(canFileReport("telecom_user", inc("Processed", "NETWORK", "Telecom")), false);
  assert.equal(canFileReport("etl", inc("Pending ETL Action", "PC & PERIPHERALS")), true);
  assert.equal(canFileReport("admin", inc("Processed")), true);
  assert.equal(canFileReport("admin", inc("New")), false);
  assert.equal(canFileReport("standard", inc("Processed")), false);
  assert.equal(statusAfterReport("telecom_user"), "Processed");
  assert.equal(statusAfterReport("etl"), "Processed");
  assert.equal(statusAfterReport("network_amc"), undefined);
  assert.equal(statusAfterReport("admin"), undefined);
});

const entry = (action: string, comment: string, at: string) => ({ action, comment, timestamp: at, author: "x" });

test("the admin may resolve only after a complete solved report of this round", () => {
  assert.ok(resolveProblem([], null));
  const solved = entry("Report: Solved", reportComment(good), "2026-12-01T10:00:00Z");
  const notSolved = entry("Report: Not Solved", reportComment({ ...good, outcome: "not_solved", details: "Beyond our scope, needs Telecom" }), "2026-12-01T11:00:00Z");
  assert.equal(resolveProblem([solved], null), null);
  assert.ok(resolveProblem([notSolved], null));
  assert.equal(solvedReportOf([solved, notSolved])?.entry, solved);
  // a hand-made entry with a one-word solution does not count
  assert.equal(solvedReportOf([entry("Report: Solved", "Issue found: cable cut here\n\nSolution provided: ok", "2026-12-01T10:00:00Z")]), null);
  // a password reset is complete by itself
  assert.equal(resolveProblem([entry("Password Reset", "reset", "2026-12-01T10:00:00Z")], null), null);
  // the admin's own report sent with the Resolve step
  assert.equal(resolveProblem([], good), null);
  assert.ok(resolveProblem([], { ...good, outcome: "not_solved" }));
  assert.ok(resolveProblem([], { ...good, details: "done" }));
});

test("a re-opening starts a new round: the old report no longer counts", () => {
  const solved = entry("Report: Solved", reportComment(good), "2026-12-01T10:00:00Z");
  const reopen = entry("re_open", "still broken", "2026-12-02T10:00:00Z");
  assert.ok(resolveProblem([solved, reopen], null));
  const again = entry("Report: Solved", reportComment({ ...good, details: "Replaced the patch cord this time" }), "2026-12-03T10:00:00Z");
  assert.equal(resolveProblem([solved, reopen, again], null), null);
});

test("a comment that only says solved is caught; a real one is not", () => {
  for (const t of ["Solved", "problem solved now", "Cable cut. Solved.", "Done", "ok fixed", "Resolved, thanks"]) assert.equal(isBareSolvedComment(t), true, t);
  for (const t of ["Replaced the faulty patch cord, now working fine", "Will visit the site at 3 pm", "Please send the IP address", ""]) assert.equal(isBareSolvedComment(t), false, t);
});

test("the first reply calls an executive's CUG a CUG, never a PAX", () => {
  assert.match(firstReplyTemplate({ name: "A B", pax: "9434791276", at: "now" }), /^Call received from A B, CUG 9434791276, at now\./);
  assert.match(firstReplyTemplate({ name: "A B", pax: "40544", at: "now" }), /, PAX 40544, at now\./);
  assert.match(firstReplyTemplate({ name: "A B", pax: "12345", at: "now" }), /, Contact no\. 12345, at now\./);
  assert.match(firstReplyTemplate({ name: "A B", pax: "9434791276", areaPax: "40544", at: "now" }), /^Call received from A B, CUG 9434791276, PAX 40544, at now\./);
  assert.equal(firstReplyTemplate({ name: "A B", pax: "  ", at: "now" }).startsWith("Call received from A B, at now."), true);
});

test("the first reply says what was understood and what will be done", () => {
  const t = firstReplyTemplate({ name: "Ram Das", pax: "40544", at: "Sat 12 Dec 2026, 10:15 am" });
  assert.match(t, /^Call received from Ram Das, PAX 40544, at Sat 12 Dec 2026, 10:15 am\./);
  assert.ok(t.includes(ISSUE_LABEL) && t.includes(ACTION_LABEL));
  assert.ok(firstReplyProblem(t));
  assert.ok(firstReplyProblem("Call accepted"));
  assert.ok(firstReplyProblem(`${t.replace(`${ISSUE_LABEL} `, `${ISSUE_LABEL} no network in office`)}`), "action still empty");
  const done = withAction(t.replace(`${ISSUE_LABEL} `, `${ISSUE_LABEL} no network in office`), "Site visit");
  assert.equal(firstReplyProblem(done), null);
  assert.equal(firstReplyProblem(withAction(done, "Remote support")), null);
  assert.match(withAction(done, "Remote support"), /Action planned: Remote support$/);
  assert.equal(firstReplyTemplate({ at: "now" }).startsWith("Call received, at now."), true);
});
