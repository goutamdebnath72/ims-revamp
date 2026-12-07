// lib/outcome.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/outcome.test.ts   (it also runs with `npm test`)
// The success / failure questions of Raise Incident: the answer buttons wear the colour border only while the question is open, and the one exit button of the "fixed" card is solid and still.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isAwaitingOutcome } from "../components/raise/outcome/outcomeState";

test("a question is open while its answer is empty, and closed once any answer is chosen", () => {
  assert.equal(isAwaitingOutcome(""), true);
  assert.equal(isAwaitingOutcome(undefined), true);
  assert.equal(isAwaitingOutcome("resolved"), false);
  assert.equal(isAwaitingOutcome("still_down"), false);
});

test("the group draws the open / closed state from that rule and adds no element of its own around the buttons", () => {
  const group = readFileSync(new URL("../components/raise/outcome/OutcomeGroup.tsx", import.meta.url), "utf8");
  assert.match(group, /data-awaiting=\{isAwaitingOutcome\(value\) \? "true" : "false"\}/);
  assert.match(group, /<div data-outcome-group=""[^>]*>\s*\{children\}\s*<\/div>/);
});

test("every success / failure question of the troubleshooters uses the group, and each 'fixed' card uses the one exit card", () => {
  const files = ["connectivity/NetworkTroubleshooter.tsx", "connectivity/SapIlinkClientChecks.tsx", "biometric/BiometricTroubleshooter.tsx"].map((f) => readFileSync(new URL(`../components/raise/${f}`, import.meta.url), "utf8"));
  const groups = files.map((s) => (s.match(/<OutcomeGroup value=/g) ?? []).length);
  assert.deepEqual(groups, [3, 2, 4]); // connectivity: partial, after restart, 10-minute wait; SAP checks: patch, restart; biometric: portal, last resort, OTP 1, OTP 2
  assert.match(files[0], /<ResolvedExitCard/);
  assert.match(files[2], /<ResolvedExitCard/);
  assert.doesNotMatch(files[0] + files[2], /Clear &amp; Reset Form/); // the old small outline copies are gone
});

test("the exit card's button is the solid success button and carries no animation class", () => {
  const card = readFileSync(new URL("../components/raise/outcome/ResolvedExitCard.tsx", import.meta.url), "utf8");
  assert.match(card, /variant="success"/);
  assert.doesNotMatch(card, /animate-|outcome-turn|data-outcome-group/);
});

test("the colour border is drawn only inside an awaiting group, never on a disabled button, and stops under reduced motion", () => {
  const css = readFileSync(new URL("../components/raise/outcome/outcome.css", import.meta.url), "utf8");
  assert.match(css, /\[data-outcome-group\]\[data-awaiting="true"\] > button:not\(:disabled\)::before/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*animation: none/);
});
