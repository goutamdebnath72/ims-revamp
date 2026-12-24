// lib/srm-triage.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/srm-triage.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { isSrmIncidentType, srmTriage, SRM_ADVICE_TEXT, SRM_PASSWORD_MAIL_ID } from "./srm-triage";
import { parseDescription } from "./raise-journey";

test("nothing chosen: not ready, no advice, no log", () => {
  assert.deepEqual(srmTriage(""), { ready: false, advice: false, summaryLines: [] });
});

test("a password change: the advice is shown and the form is not ready (nothing is raised)", () => {
  const t = srmTriage("password");
  assert.equal(t.ready, false);
  assert.equal(t.advice, true);
  assert.deepEqual(t.summaryLines, []);
});

test("something else: the form is ready and the choice is written into the description", () => {
  const t = srmTriage("other");
  assert.equal(t.ready, true);
  assert.equal(t.advice, false);
  const p = parseDescription(`My words\n\n${t.summaryLines.join("\n")}`);
  assert.equal(p.text, "My words");
  assert.equal(p.checks.length, 1);
  assert.equal(p.checks[0].kind, "srm");
  assert.equal(p.checks[0].steps.length, 1);
  assert.match(p.checks[0].result, /Not a password change/);
});

test("the advice names the one mail id, and the id is kept in one place", () => {
  assert.equal(SRM_PASSWORD_MAIL_ID, "dsp_epsmon");
  assert.ok(SRM_ADVICE_TEXT.includes(SRM_PASSWORD_MAIL_ID.toUpperCase()));
  assert.match(SRM_ADVICE_TEXT, /sign in to SAP/i);
  assert.match(SRM_ADVICE_TEXT, /inside your own SAP account/i);
});

test("the SRM Portal type is found by its name, and no other type is taken for it", () => {
  assert.equal(isSrmIncidentType("SRM PORTAL"), true);
  assert.equal(isSrmIncidentType("srm portal"), true);
  assert.deepEqual(["SAP FUNCTIONAL - MM/SRM", "NETWORK", "CCTV", "", null, undefined].map(isSrmIncidentType), [false, false, false, false, false, false]);
});
