// lib/epms-triage.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/epms-triage.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { epmsContact, EPMS_ADVICE_LEAD, EPMS_PASSWORD_HANDLER_MOBILE, EPMS_PASSWORD_HANDLER_TICKET, epmsAdviceSteps, epmsHandlerLine, epmsTriage, isEpmsIncidentType } from "./epms-triage";
import { parseDescription } from "./raise-journey";

test("nothing chosen: not ready, no advice, no log", () => {
  assert.deepEqual(epmsTriage(""), { ready: false, advice: false, summaryLines: [] });
});

test("a password reset: the advice is shown and the form is not ready (nothing is raised)", () => {
  const t = epmsTriage("password");
  assert.equal(t.ready, false);
  assert.equal(t.advice, true);
  assert.deepEqual(t.summaryLines, []);
});

test("something else: the form is ready and the choice is written into the description", () => {
  const t = epmsTriage("other");
  assert.equal(t.ready, true);
  assert.equal(t.advice, false);
  const p = parseDescription(`My words\n\n${t.summaryLines.join("\n")}`);
  assert.equal(p.text, "My words");
  assert.equal(p.checks.length, 1);
  assert.equal(p.checks[0].kind, "epms");
  assert.equal(p.checks[0].steps.length, 1);
  assert.match(p.checks[0].result, /Not a password reset/);
});

test("the advice names the executive with the designation the database has TODAY, and none is written in the code", () => {
  const now = { name: "DASHRATH RAWANI", designation: "Asst. General Manager", department: "HR" };
  assert.equal(epmsHandlerLine(now), "DASHRATH RAWANI, AGM (HR)");
  // promoted tomorrow: the line follows the database, nothing in the code changes
  assert.equal(epmsHandlerLine({ ...now, designation: "General Manager" }), "DASHRATH RAWANI, GM (HR)");
  assert.deepEqual(epmsContact({ ...now, designation: "General Manager" }), { name: "DASHRATH RAWANI", designation: "General Manager", department: "HR", mobile: "9434798997" });
  assert.match(EPMS_ADVICE_LEAD, /C&IT does not reset/);
});

test("a grade instead of a designation is not shown, and an unknown executive is not guessed", () => {
  assert.equal(epmsHandlerLine({ name: "SOMEONE", designation: "S-11", department: "HR" }), "SOMEONE (HR)");
  assert.equal(epmsHandlerLine({ name: "SOMEONE", designation: null, department: null }), "SOMEONE");
  assert.equal(epmsHandlerLine(null), "the executive who does this work");
  assert.deepEqual(epmsContact(null), { name: "The executive who does this work", designation: null, department: null, mobile: "9434798997" });
});

test("only the executive's ticket number and CUG mobile number are written in the code, and the number is told to the person", () => {
  assert.match(EPMS_PASSWORD_HANDLER_TICKET, /^\d{6}$/);
  assert.equal(EPMS_PASSWORD_HANDLER_MOBILE, "9434798997");
  assert.ok(epmsAdviceSteps(null)[0].includes("shown below"));
});

test("the EPMS Password type is found by its name, and no other type is taken for it", () => {
  assert.equal(isEpmsIncidentType("EPMS PASSWORD"), true);
  assert.equal(isEpmsIncidentType("epms password"), true);
  assert.deepEqual(["ESS PASSWORD", "SRM PORTAL", "SAP PASSWORD/AUTHENTICATION", "", null, undefined].map(isEpmsIncidentType), [false, false, false, false, false, false]);
});
