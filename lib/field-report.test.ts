// Run: node --import ./lib/test-alias.mjs --test lib/field-report.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  REPORT_MIN_WORDS, reportTextStatus, canCorrectReport, filedReportOf, visibleTrail,   ACTION_LABEL, CLARIFIED_LABEL, CLEAR_WORDS, ISSUE_LABEL, callLine, canFileReport, composeFirstReply, firstReplyProblem, isBareSolvedComment, parseReport, reportAction, reportComment, reportProblem, resolveProblem, solvedReportOf, statusAfterReport,
} from "./field-report";
import { isFirstReplyEntry } from "./first-reply-race";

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
  assert.match(callLine({ name: "A B", pax: "9434791276", at: "now" }), /^Call received from A B, CUG 9434791276, at now\./);
  assert.match(callLine({ name: "A B", pax: "40544", at: "now" }), /, PAX 40544, at now\./);
  assert.match(callLine({ name: "A B", pax: "12345", at: "now" }), /, Contact no\. 12345, at now\./);
  assert.match(callLine({ name: "A B", pax: "9434791276", areaPax: "40544", at: "now" }), /^Call received from A B, CUG 9434791276, PAX 40544, at now\./);
  assert.equal(callLine({ name: "A B", pax: "  ", at: "now" }).startsWith("Call received from A B, at now."), true);
});

test("the first reply is built from the answers of the steps, in the labelled form the server checks", () => {
  const line = callLine({ name: "Ram Das", pax: "40544", at: "Sat 12 Dec 2026, 10:15 am" });
  assert.equal(line, "Call received from Ram Das, PAX 40544, at Sat 12 Dec 2026, 10:15 am.");
  assert.equal(callLine({ at: "now" }), "Call received, at now.");
  const base = { line, issue: "no network in office", action: "Site visit" };
  // not answered yet, or "no" without a way: only the call line, so it cannot be sent
  assert.equal(composeFirstReply({ ...base, understood: null, clarified: null }), line);
  assert.equal(composeFirstReply({ ...base, understood: "no", clarified: null }), line);
  assert.ok(firstReplyProblem(line));
  assert.ok(firstReplyProblem("Call accepted"));
  // clear: the admin's judgment alone; nothing else is asked or written, and the reply is complete
  const yes = composeFirstReply({ ...base, understood: "yes", clarified: null });
  assert.equal(yes, `${line}\n${ISSUE_LABEL} ${CLEAR_WORDS}`);
  assert.equal(firstReplyProblem(yes), null);
  assert.ok(isFirstReplyEntry({ action: "Action Taken", comment: yes }), "a clear reply is still a first reply for the race rule");
  // the clear words do not excuse a reply that claims a doubt was cleared
  assert.ok(firstReplyProblem(`${line}\n${ISSUE_LABEL} ${CLEAR_WORDS}\n${CLARIFIED_LABEL} Phone call with the caller`));
  // no: the way it was cleared up is written, and the issue text does not swallow it
  const no = composeFirstReply({ ...base, understood: "no", clarified: "sp_admin" });
  assert.match(no, new RegExp(`\\n${CLARIFIED_LABEL} Talk with a sup-admin\\n${ACTION_LABEL} Site visit$`));
  assert.equal(firstReplyProblem(no), null);
  assert.match(composeFirstReply({ ...base, understood: "no", clarified: "caller" }), /Clarified by: Phone call with the caller/);
  // after a doubt the issue and the action must both be said
  assert.ok(firstReplyProblem(composeFirstReply({ ...base, issue: "", understood: "no", clarified: "caller" })));
  assert.ok(firstReplyProblem(composeFirstReply({ ...base, action: "", understood: "no", clarified: "caller" })));
});

test("the word counter agrees with the report rules", () => {
  assert.deepEqual(reportTextStatus(""), { words: 0, enough: false, ok: false });
  assert.equal(reportTextStatus("utp loose").ok, false);
  assert.equal(reportTextStatus("utp loose").words, 2);
  assert.equal(reportTextStatus("solved and done now").ok, false);
  assert.equal(reportTextStatus("UTP cable was loose").ok, true);
  assert.equal(REPORT_MIN_WORDS, 3);
});

// My rule, 2026-12-18: one report per round, locked once filed; one correction, which deletes the old report's words (an empty marker stays, not listed).
const ent = (action: string, author: string, id = action + author) => ({ id, action, author });
test("a filed report locks the form and allows one correction", () => {
  const trail = [ent("Referred to Vendor", "admin"), ent("Report: Solved", "net", "r1")];
  assert.equal(filedReportOf(trail, "net")?.id, "r1");
  assert.equal(filedReportOf(trail, "other"), null);
  assert.equal(canCorrectReport("network_amc", "Processed", trail, "net"), true);
  assert.equal(canCorrectReport("admin", "Processed", trail, "net"), false);
  assert.equal(canCorrectReport("network_amc", "Resolved", trail, "net"), false);
});

test("after the correction is used, the report is final; a withdrawn report is not listed; a new round starts fresh", () => {
  const used = [ent("Referred to Vendor", "admin"), ent("Report: Withdrawn", "net"), ent("Report: Solved", "net", "r2")];
  assert.equal(canCorrectReport("network_amc", "Processed", used, "net"), false);
  assert.deepEqual(visibleTrail(used).map((e) => e.action), ["Referred to Vendor", "Report: Solved"]);
  const again = [...used, ent("Referred to Vendor", "admin")];
  assert.equal(filedReportOf(again, "net"), null);
  assert.equal(canCorrectReport("network_amc", "Processed", [...again, ent("Report: Solved", "net")], "net"), true);
});
