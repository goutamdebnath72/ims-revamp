// lib/troubleshooting.ts: no referral without concrete troubleshooting.
import test from "node:test";
import assert from "node:assert/strict";
import { AUDIT_ACTIONS } from "./constants";
import { CHECKLISTS, adminRecordComment, adminRecordOf, adminRecordProblem, parseAdminRecord, raiserCheckOf, referralProblem, referralsOf, troubleshootingState, vendorMayView, VENDOR_GATE_FROM, type AdminRecord } from "./troubleshooting";

const GUIDED = ["Cannot open SAP", "", "=== Guided Connectivity Self-Check (Sequential Log) ===", "1. PC Start (that PC): Windows starts properly and the desktop appears.", "2. PC Services Checked: Does Not Open: SAP | Opens: www.dsp.com", "RESULT: The PC is fine; SAP alone fails, so it is not the PC."].join("\n");
const SKIPPED = ["No network", "", "=== Guided Connectivity Self-Check ===", "Selection: Request Visit Directly (user declined / unable to run self-checks)."].join("\n");
const NOCONCLUSION = ["No network", "", "=== Guided Connectivity Self-Check (Sequential Log) ===", "1. PC Start (that PC): Windows starts properly."].join("\n");
const inc = (type: string, description: string, auditTrail: { action: string; comment: string; timestamp?: string; id?: string }[] = [], reportedOn = "2026-12-14T10:00:00Z") => ({ incidentType: { name: type }, description, auditTrail, reportedOn });

const record = (type: string, over: Partial<AdminRecord> = {}): AdminRecord => ({
  contactName: "Mohd Anwar Ullah",
  contactPhone: "42046",
  checks: CHECKLISTS[type as "network"].map((question) => ({ question, answer: "Yes" as const })),
  found: "The link light at the PC port stays off even with a second cable, so the wall socket looks dead.",
  ...over,
});

test("where each type can be referred", () => {
  assert.deepEqual(referralsOf("NETWORK"), ["telecom", "network_vendor"]);
  assert.deepEqual(referralsOf("PC & PERIPHERALS"), ["etl"]);
  assert.deepEqual(referralsOf("Biometric"), ["biometric_vendor"]);
  assert.deepEqual(referralsOf("SAP FUNCTIONAL"), []);
});

test("the person's self-check: complete, skipped, without a conclusion, or none", () => {
  assert.equal(raiserCheckOf(inc("NETWORK", GUIDED)), "complete");
  assert.equal(raiserCheckOf(inc("NETWORK", SKIPPED)), "skipped");
  assert.equal(raiserCheckOf(inc("NETWORK", NOCONCLUSION)), "incomplete");
  assert.equal(raiserCheckOf(inc("NETWORK", "No network at all")), "none");
  assert.equal(raiserCheckOf(inc("PC & PERIPHERALS", "Monitor dead")), "none");
});

test("a complete self-check is enough; a skipped, unfinished or missing one needs the admin's record", () => {
  assert.equal(troubleshootingState(inc("NETWORK", GUIDED)).ok, true);
  assert.equal(troubleshootingState(inc("NETWORK", GUIDED)).by, "user");
  for (const d of [SKIPPED, NOCONCLUSION, "No network at all"]) {
    const s = troubleshootingState(inc("NETWORK", d));
    assert.equal(s.ok, false, d);
    assert.match(s.need ?? "", /record them first/);
    assert.match(referralProblem(inc("NETWORK", d), "telecom") ?? "", /record them first/);
  }
  assert.equal(troubleshootingState(inc("PC & PERIPHERALS", "Monitor dead")).ok, false);
  assert.equal(troubleshootingState(inc("SAP FUNCTIONAL", "x")).ok, true, "a type with no referral path is not gated");
});

test("the admin's record is stored as labelled lines and read back", () => {
  const rec = record("pc");
  const text = adminRecordComment(rec, "PC & PERIPHERALS");
  assert.deepEqual(parseAdminRecord({ action: AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING, comment: text }), rec);
  assert.equal(parseAdminRecord({ action: "Action Taken", comment: text }), null);
});

test("a valid record opens the referral; an incomplete or vague one does not", () => {
  const trail = (rec: AdminRecord, type: string) => [{ id: "e1", action: AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING, comment: adminRecordComment(rec, type), timestamp: "2026-12-14T10:05:00Z" }];
  const ok = inc("PC & PERIPHERALS", "Monitor dead", trail(record("pc"), "PC & PERIPHERALS"));
  assert.equal(troubleshootingState(ok).by, "admin");
  assert.equal(referralProblem(ok, "etl"), null);
  assert.match(referralProblem(ok, "telecom") ?? "", /cannot be referred/);
  assert.match(adminRecordProblem(record("pc", { found: "checked, ok" }), "PC & PERIPHERALS") ?? "", /at least 6 words/);
  assert.match(adminRecordProblem(record("pc", { contactName: "" }), "PC & PERIPHERALS") ?? "", /name/);
  assert.match(adminRecordProblem(record("pc", { contactPhone: "abc" }), "PC & PERIPHERALS") ?? "", /phone/i);
  assert.match(adminRecordProblem(record("pc", { checks: record("pc").checks.slice(1) }), "PC & PERIPHERALS") ?? "", /Answer every check/);
  assert.equal(adminRecordProblem(record("pc"), "PC & PERIPHERALS"), null);
});

test("a re-opening starts the troubleshooting again", () => {
  const rec = adminRecordComment(record("pc"), "PC & PERIPHERALS");
  const reopened = inc("PC & PERIPHERALS", "Monitor dead", [
    { id: "e1", action: AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING, comment: rec, timestamp: "2026-12-14T10:05:00Z" },
    { id: "e2", action: "re_open", comment: "again dead", timestamp: "2026-12-15T10:05:00Z" },
  ]);
  assert.equal(adminRecordOf(reopened), null);
  assert.equal(troubleshootingState(reopened).ok, false);
});

test("the vendors see an incident only after the admin referred it, but older incidents stay visible", () => {
  assert.equal(vendorMayView(inc("NETWORK", GUIDED)), false);
  assert.equal(vendorMayView(inc("NETWORK", GUIDED, [{ action: AUDIT_ACTIONS.REFERRED_TO_VENDOR, comment: "x" }])), true);
  assert.equal(vendorMayView(inc("NETWORK", GUIDED, [], new Date(VENDOR_GATE_FROM.getTime() - 1000).toISOString())), true);
});
