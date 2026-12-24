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

// ---- a self-check that went to its very end counts as finished (my fix, 2026-12-24): the admin was asked to phone the person although the person had done every step
const HEAD = "=== Guided Connectivity Self-Check (Sequential Log) ===";
const OLD_TEN_MIN = ["No network on PC", "", HEAD, "1. PC Start (that PC): Windows starts properly and the desktop appears.", "2. PC Services Checked: Does Not Open: www.dsp.com (Intranet), SAP, Internet (Google / sail.in)", "3. PC Restart & 30s Wait: Performed — no service restored after reboot.", "4. Modem: The PC's connection does not go through a modem.", "5. Rear LAN Port LEDs: ONLY the steady (link) light glows and it never blinks; the blinking light is OFF (the wire link is good, but no data moves).", "6. 10-Min Wait & Second Restart: Performed — still offline (C&IT Console PAX 42046 notified; forward to Network Team)."].join("\n");

test("a log that ended with the 10-minute wait and 'still offline' is finished even without a RESULT line (incidents raised before the fix)", () => {
  assert.equal(raiserCheckOf(inc("NETWORK", OLD_TEN_MIN)), "complete");
  assert.equal(troubleshootingState(inc("NETWORK", OLD_TEN_MIN)).ok, true);
  assert.equal(referralProblem(inc("NETWORK", OLD_TEN_MIN), "network_vendor"), null);
});

test("an old application-level log that ended with 'issue persists' is finished; 'every item opens' and a half-done log are not", () => {
  const persists = ["Some SAP problem", "", HEAD, "1. PC Start (that PC): ok", "2. PC Services Checked: Does Not Open: SAP | Opens: www.dsp.com (Intranet)", "3. Final Confirmation: Confirmed issue persists after checks — proceed for C&IT / Executive action."].join("\n");
  const allOpen = ["Something odd", "", HEAD, "1. PC Start (that PC): ok", "2. PC Services Checked: Opens: www.dsp.com (Intranet), SAP", "3. Final Confirmation: Every item and every page opens; the person describes the problem below."].join("\n");
  assert.equal(raiserCheckOf(inc("NETWORK", persists)), "complete");
  assert.equal(raiserCheckOf(inc("NETWORK", allOpen)), "incomplete");
  assert.equal(raiserCheckOf(inc("NETWORK", OLD_TEN_MIN.split("\n").slice(0, -1).join("\n"))), "incomplete"); // stopped before the wait: not finished
  assert.equal(raiserCheckOf(inc("NETWORK", NOCONCLUSION)), "incomplete");
});

test("the Raise page now writes a RESULT line where the log ends at the 10-minute wait, at 'issue persists', and where a dsp.com page still fails (never where everything opens)", async () => {
  const { lanLightsWaitResult } = await import("./lan-lights-answer");
  const { pagesResult } = await import("./dsp-pages");
  assert.match(lanLightsWaitResult("steady_only"), /^RESULT: .*only the steady light.*Network Team/);
  assert.match(lanLightsWaitResult("blinking_ok"), /^RESULT: .*physical link is healthy.*Network Team/);
  assert.match(pagesResult("other"), /^RESULT:/);
  assert.match(pagesResult("universal"), /^RESULT:/);
  assert.equal(pagesResult("none"), "");
  const { readFileSync } = await import("node:fs");
  const net = readFileSync(new URL("../components/raise/connectivity/NetworkTroubleshooter.tsx", import.meta.url), "utf8");
  assert.match(net, /summaryLines: log\(lanLightsWaitResult\(lanLightsOutcome\)\)/);
  assert.match(net, /RESULT: Application-level fault:/);
  // and each of those logs is read back as finished
  assert.equal(raiserCheckOf(inc("NETWORK", ["x", "", HEAD, "1. PC Start (that PC): ok", "2. PC Services Checked: Does Not Open: SAP", lanLightsWaitResult("steady_only")].join("\n"))), "complete");
});
