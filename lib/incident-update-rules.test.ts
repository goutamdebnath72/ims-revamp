// Run: node --import ./lib/test-alias.mjs --test lib/incident-update-rules.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { updateProblem } from "./incident-update-rules";
import { reportComment } from "./field-report";

const report = { issueFound: "LAN cable cut near the switch", outcome: "solved", details: "Replaced the cable and tested the port" };
const solvedEntry = { action: "Report: Solved", comment: reportComment(report as never), timestamp: "2026-12-01T10:00:00Z" };
const FIRST = "Call received from Ram, PAX 40544, at now.\nIssue understood: no network in the office\nAction planned: Site visit";

test("a client cannot write a report action by hand", () => {
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { action: "Report: Solved", comment: "whatever it is" } }));
  assert.ok(updateProblem({ role: "network_amc", status: "Processed", body: { action: "report: solved", comment: "x" } }));
});

test("an incomplete report is refused", () => {
  assert.ok(updateProblem({ role: "network_amc", status: "Processed", body: { report: { issueFound: "solved", outcome: "solved", details: "done" } } }));
  assert.equal(updateProblem({ role: "network_amc", status: "Processed", body: { report } }), null);
});

test("the admin's first reply on a New incident must say what was understood and planned", () => {
  assert.ok(updateProblem({ role: "admin", status: "New", body: { comment: "Call accepted" } }));
  assert.ok(updateProblem({ role: "sys_admin", status: "New", body: { newType: "NETWORK" } }));
  assert.equal(updateProblem({ role: "admin", status: "New", body: { comment: FIRST } }), null);
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: { comment: "Call accepted" } }), null, "only the first reply");
});

test("resolving needs a report, or one sent with the step, and only from Processed", () => {
  const body = { status: "Resolved", comment: "Resolved.", action: "resolve" };
  assert.ok(updateProblem({ role: "admin", status: "Processed", trail: [], body }));
  assert.equal(updateProblem({ role: "admin", status: "Processed", trail: [solvedEntry], body }), null);
  assert.equal(updateProblem({ role: "admin", status: "Processed", trail: [], body: { ...body, report } }), null);
  assert.ok(updateProblem({ role: "admin", status: "Processed", trail: [], body: { ...body, report: { ...report, outcome: "not_solved" } } }));
  assert.ok(updateProblem({ role: "admin", status: "New", trail: [solvedEntry], body }));
  assert.ok(updateProblem({ role: "admin", status: "Pending Telecom Action", trail: [solvedEntry], body }));
});

test("a plain comment that only says solved is refused for the support side, not for the requestor", () => {
  assert.ok(updateProblem({ role: "network_amc", status: "Processed", body: { comment: "Solved" } }));
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { comment: "problem solved now" } }));
  assert.equal(updateProblem({ role: "network_amc", status: "Processed", body: { comment: "Engineer reached the site at 3 pm" } }), null);
  assert.equal(updateProblem({ role: "standard", status: "Processed", body: { comment: "Solved" } }), null);
  // closing or accepting a resolution carries its own comment
  assert.equal(updateProblem({ role: "standard", status: "Resolved", body: { status: "Closed", comment: "Solved" } }), null);
});

test("closing needs a reason from the list for that person and state", () => {
  const close = (extra: Record<string, unknown>) => ({ status: "Closed", comment: "closing it", ...extra });
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: close({}) }), "no reason");
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: close({ closingReason: "Made up" }) }));
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: close({ closingReason: "Duplicate Incident" }) }), null);
  assert.equal(updateProblem({ role: "admin", status: "Resolved", body: close({ closingReason: "No response from the user after resolution" }) }), null);
  assert.ok(updateProblem({ role: "admin", status: "Resolved", body: close({ closingReason: "Duplicate Incident" }) }));
  // the requestor: a reason when closing a Processed one, none when accepting a Resolved one
  assert.ok(updateProblem({ role: "standard", status: "Processed", body: close({}) }));
  assert.equal(updateProblem({ role: "standard", status: "Processed", body: close({ closingReason: "Other" }) }), null);
  assert.equal(updateProblem({ role: "standard", status: "Resolved", body: close({ action: "accept_close" }) }), null);
  assert.equal(updateProblem({ role: "admin", status: "Resolved", asRequestor: true, body: close({ action: "accept_close" }) }), null);
  assert.ok(updateProblem({ role: "standard", status: "Resolved", body: { status: "Closed", comment: "  " } }), "a comment is needed");
});

test("re-opening needs the reason in words", () => {
  assert.ok(updateProblem({ role: "standard", status: "Closed", body: { status: "Processed", action: "re_open", comment: "no" } }));
  assert.equal(updateProblem({ role: "standard", status: "Closed", body: { status: "Processed", action: "re_open", comment: "it is still not working" } }), null);
  assert.equal(updateProblem({ role: "standard", status: "Resolved", body: { status: "Processed", action: "re_open", comment: "not solved at all" } }), null);
});

// ---- no referral without concrete troubleshooting (lib/troubleshooting.ts)
import { CHECKLISTS, adminRecordComment } from "./troubleshooting";
const GUIDED = ["Cannot open SAP", "", "=== Guided Connectivity Self-Check (Sequential Log) ===", "1. PC Start (that PC): Windows starts properly.", "2. PC Services Checked: Does Not Open: SAP | Opens: www.dsp.com", "RESULT: The PC is fine; SAP alone fails."].join("\n");
const SKIPPED = "No network\n\n=== Guided Connectivity Self-Check ===\nSelection: Request Visit Directly (user declined / unable to run self-checks).";
const net = (description: string, auditTrail: never[] = []) => ({ incidentType: { name: "NETWORK" }, description, auditTrail, reportedOn: "2026-12-14T10:00:00Z" });
const rec = { contactName: "Mohd Anwar Ullah", contactPhone: "42046", checks: CHECKLISTS.network.map((question) => ({ question, answer: "Yes" })), found: "The link light at the PC port stays off with a second cable, so the wall socket is dead." };

test("the admin cannot refer to Telecom, ETL or a vendor when the person skipped the self-check and there is no record", () => {
  assert.match(updateProblem({ role: "admin", status: "Processed", body: { telecomTasks: ["x"], comment: "c" }, incident: net(SKIPPED) }) ?? "", /record them first/);
  assert.match(updateProblem({ role: "sys_admin", status: "Processed", body: { referToVendor: "network_vendor" }, incident: net(SKIPPED) }) ?? "", /record them first/);
  assert.match(updateProblem({ role: "admin", status: "Processed", body: { etlTasks: ["x"], comment: "c" }, incident: { ...net(SKIPPED), incidentType: { name: "PC & PERIPHERALS" } } }) ?? "", /record them first/);
});

test("a complete self-check of the person is enough for the referral", () => {
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: { telecomTasks: ["x"], comment: "c" }, incident: net(GUIDED) }), null);
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: { referToVendor: "network_vendor" }, incident: net(GUIDED) }), null);
});

test("the admin's own record opens the referral, and it must be complete", () => {
  const recorded = net(SKIPPED, [{ id: "T1", action: "Admin Troubleshooting", comment: adminRecordComment(rec as never, "NETWORK"), timestamp: "2026-12-14T10:05:00Z" }] as never);
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: { telecomTasks: ["x"], comment: "c" }, incident: recorded }), null);
  assert.equal(updateProblem({ role: "admin", status: "Processed", body: { troubleshooting: rec }, incident: net(SKIPPED) }), null);
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { troubleshooting: { ...rec, found: "checked ok" } }, incident: net(SKIPPED) }));
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { troubleshooting: { ...rec, checks: [] } }, incident: net(SKIPPED) }));
});

test("only the admin records, only after the first reply, and the two actions cannot be typed by hand", () => {
  assert.ok(updateProblem({ role: "network_amc", status: "Processed", body: { troubleshooting: rec }, incident: net(SKIPPED) }));
  assert.ok(updateProblem({ role: "admin", status: "New", body: { troubleshooting: rec }, incident: net(SKIPPED) }));
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { action: "Admin Troubleshooting", comment: "x" }, incident: net(SKIPPED) }));
  assert.ok(updateProblem({ role: "admin", status: "Processed", body: { action: "Referred to Vendor", comment: "x" }, incident: net(SKIPPED) }));
  assert.ok(updateProblem({ role: "network_amc", status: "Processed", body: { referToVendor: "network_vendor" }, incident: net(GUIDED) }));
});
