// Run: node --import ./lib/test-alias.mjs --test lib/bams-attendance.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  BAMS_CIT_CONTACT,
  BAMS_VENDOR_CONTACT,
  MACHINE_PROBLEMS,
  absentLog,
  afterHodAdvice,
  afterVendorAdvice,
  contactText,
  machineLog,
  vendorAdvice,
} from "./bams-attendance";
import { parseDescription } from "./raise-journey";

test("names the contacts the owner gave", () => {
  assert.equal(contactText(BAMS_CIT_CONTACT), "Mr. Rakesh Ojha (C&IT), mobile 9434792593");
  assert.ok(contactText(BAMS_VENDOR_CONTACT).includes("Mr. Pavan Rathi"));
  assert.ok(contactText(BAMS_VENDOR_CONTACT).includes("7042903160"));
});

test("sends the person to the HOD first and to C&IT only after that", () => {
  assert.ok(afterHodAdvice().includes("already consulted your HOD"));
  assert.ok(afterHodAdvice().endsWith(":"));
  assert.equal(afterVendorAdvice(), "You may contact:");
});

test("sends every machine problem to the vendor's in-charge first", () => {
  for (const p of MACHINE_PROBLEMS) assert.ok(vendorAdvice(p.value).endsWith("please contact:") || vendorAdvice(p.value).endsWith("Please contact:"));
  assert.ok(vendorAdvice("time_mismatch").includes("time of the machine"));
});

test("writes logs the incident story reads back, with the C&IT contact as the conclusion", () => {
  const logs = [absentLog(), ...MACHINE_PROBLEMS.map((p) => machineLog(p.value))];
  for (const lines of logs) {
    const parsed = parseDescription(["my words", "", ...lines].join("\n"));
    assert.equal(parsed.text, "my words");
    assert.equal(parsed.checks.length, 1);
    assert.equal(parsed.checks[0].kind, "biometric");
    assert.ok(parsed.checks[0].steps.length >= 3);
    assert.ok(parsed.checks[0].result.includes("9434792593"));
  }
});
