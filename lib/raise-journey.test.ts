// lib/raise-journey.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/raise-journey.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { parseContactPax, parseSapAccount, journeySummary, parseDescription, partTone } from "./raise-journey";
import { cctvTriage, INITIAL_CCTV_ANSWERS } from "./cctv-triage";
import { INITIAL_SERVICE_STATUS } from "./connectivity-services";

test("an incident without a self-check is just the words", () => {
  const p = parseDescription("Printer not working\nsince morning");
  assert.equal(p.text, "Printer not working\nsince morning");
  assert.deepEqual(p.checks, []);
  assert.equal(p.sapAccount, "");
  assert.equal(parseDescription(null).text, "");
  assert.equal(parseDescription("").checks.length, 0);
});

test("a connectivity log is split into steps, parts and the result, below the person's words", () => {
  const d = [
    "Nothing opens in my room",
    "",
    "=== Guided Connectivity Self-Check (Sequential Log) ===",
    "1. PC Start (that PC): Windows starts properly and the desktop appears.",
    "2. PC Services Checked: Does Not Open: www.dsp.com, SAP | Opens: iLink | Proxy Not Set: Internet",
    "3. Modem: The PC's connection does not go through a modem.",
    "RESULT: Physical link issue — forward to Network Team.",
  ].join("\n");
  const p = parseDescription(d);
  assert.equal(p.text, "Nothing opens in my room");
  assert.equal(p.checks.length, 1);
  const c = p.checks[0];
  assert.equal(c.kind, "connectivity");
  assert.equal(c.steps.length, 3);
  assert.equal(c.steps[1].label, "PC Services Checked");
  assert.deepEqual(c.steps[1].parts.map(partTone), ["bad", "good", "plain"]);
  assert.equal(c.result, "Physical link issue — forward to Network Team.");
  assert.equal(c.direct, false);
});

test("the SAP account line is taken out of the words", () => {
  const p = parseDescription("Please unlock\n\nSAP Account Type: Single User (SAIL P/No: 123)");
  assert.equal(p.text, "Please unlock");
  assert.equal(p.sapAccount, "Single User (SAIL P/No: 123)");
});

test("'Request Visit Directly' is recognised and has no steps", () => {
  const p = parseDescription(["Cannot sign in", "", "=== Guided Connectivity Self-Check ===", "Selection: Request Visit Directly (user declined / unable to run self-checks).", "Requestor Note: desktop not accessible"].join("\n"));
  assert.equal(p.checks[0].direct, true);
  assert.equal(p.checks[0].steps.length, 0);
  assert.equal(p.checks[0].notes.length, 2);
  assert.ok(journeySummary(p).includes("visit"));
});

test("biometric and CCTV logs are recognised; two logs in one description both come out", () => {
  const p = parseDescription(["x", "", "=== Guided Biometric Self-Check (Sequential Log) ===", "1. Symptom Selected: OTP not received.", "=== CCTV Self-Check (Sequential Log) ===", "1. Cameras Affected: ALL.", "RESULT: Telecom."].join("\n"));
  assert.deepEqual(p.checks.map((c) => c.kind), ["biometric", "cctv"]);
  assert.equal(p.checks[1].result, "Telecom.");
});

test("a line of the person's own that only looks like a header is not taken for a log", () => {
  const p = parseDescription("see === Some Other Log ===\n1. not a step");
  assert.equal(p.checks.length, 0);
  assert.ok(p.text.includes("=== Some Other Log ==="));
});

test("what the CCTV self-check really writes reads back: the steps in order and its RESULT", () => {
  const t = cctvTriage({ ...INITIAL_CCTV_ANSWERS, scope: "all", power: "on", link: "pc", pcStart: "broken", services: INITIAL_SERVICE_STATUS }, { etlPax: ["40544"] });
  const p = parseDescription(`words\n\n${t.summaryLines.join("\n")}`);
  assert.equal(p.checks[0].kind, "cctv");
  assert.equal(p.checks[0].steps.map((s) => s.n).join(), "1,2,3,4");
  assert.ok(p.checks[0].steps[3].label.startsWith("PC Start"));
  assert.ok(p.checks[0].result.startsWith("NOT a network fault"));
  assert.ok(p.checks[0].result.includes("ETL"));
});

test("the summary line says how many steps and the conclusion", () => {
  const p = parseDescription("a\n\n=== CCTV Self-Check (Sequential Log) ===\n1. A: b\n2. C: d\nRESULT: Telecom.");
  assert.equal(journeySummary(p), "2 self-check steps done before raising. Telecom.");
  assert.equal(journeySummary(parseDescription("a")), "The person raised it directly, without a self-check.");
});

test("an old 'Not Installed / Proxy N/A' piece is read back as the two true parts", () => {
  const d = "=== Guided Connectivity Self-Check (Sequential Log) ===\n1. PC Start (that PC): ok\n2. PC Services Checked: Does Not Open: www.dsp.com (Intranet), Internet (Google / sail.in) | Not Installed / Proxy N/A: SAP, iLink";
  const step = parseDescription(d).checks[0].steps[1];
  assert.deepEqual(step.parts, ["Does Not Open: www.dsp.com (Intranet), Internet (Google / sail.in)", "Not Installed: SAP, iLink"]);
});

test("the SAP account line is read into the group ID, the screen status and the action (old 'Multi User' lines too)", () => {
  const line = "Group User (SAP Sign-in ID: CCMSI | SAP Screen Status: Locked in Red | Requested Action: Reset password & unlock the ID (user unsure of current password))";
  const a = parseSapAccount(line);
  assert.deepEqual([a.mode, a.loginId, a.screenStatus, a.action], ["group", "ccmsi", "Locked in Red", "Reset password & unlock the ID (user unsure of current password)"]);
  assert.equal(parseSapAccount(line.replace("Group User", "Multi User")).loginId, "ccmsi");
  assert.equal(parseSapAccount(line.replace("Sign-in ID", "Sign-in ID")).loginId, "ccmsi"); // an incident saved before 2026-12-24 says "SAP Sign-in ID"
  const s = parseSapAccount("Single User (SAIL P/No: 123)");
  assert.deepEqual([s.mode, s.pNo, s.loginId], ["single", "123", ""]);
  assert.equal(parseSapAccount("something else").mode, "other");
  assert.equal(parseSapAccount("").mode, "other");
});

test("the two answers under a typed PAX are read from their line and kept out of the person's words", () => {
  const d = parseDescription("It is slow.\n\nContact PAX: PAX 42099 | PAX Active: Yes | Available For C&IT Call: No");
  assert.equal(d.text, "It is slow.");
  assert.deepEqual(parseContactPax(d.contactPax), { active: "Yes", available: "No" });
  assert.deepEqual(parseContactPax("PAX 42099 | PAX Active: No"), { active: "No", available: "" });
  assert.deepEqual(parseContactPax(parseDescription("old incident").contactPax), { active: "", available: "" });
});
