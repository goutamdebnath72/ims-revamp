// lib/phone-call.test.ts: I check that the way out of a self-check is the standard user's privilege, never an admin's or a sup-admin's (lib/phone-call.ts), and that the checks really use the rule.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPhoneCall, noWayOut, onBehalfOfFor } from "./phone-call";

test("an admin or sup-admin has no way out, whoever they raise for; everybody else keeps it", () => {
  assert.equal(noWayOut(true), true);
  assert.equal(noWayOut(false), false, "a standard user may still skip: from another PC, or raised by an executive of the department");
});

test("the questions are worded for the admin only when an admin raises for another person; the name may still be unknown", () => {
  assert.equal(isPhoneCall(onBehalfOfFor(false, "Milan")), false);
  assert.equal(isPhoneCall(onBehalfOfFor(true, "Milan")), true);
  assert.equal(isPhoneCall(onBehalfOfFor(true, null)), true);
  assert.equal(onBehalfOfFor(true, undefined), "");
});

test("the three checks that have a way out take it away exactly by this rule, and the form tells them the role", () => {
  for (const f of ["connectivity/NetworkTroubleshooter.tsx", "biometric/BiometricTroubleshooter.tsx", "sapgui/SapGuiInstallTroubleshooter.tsx"]) {
    const src = readFileSync(new URL(`../components/raise/${f}`, import.meta.url), "utf8");
    assert.match(src, /noWayOut\(isAdmin\)/, f);
  }
  const form = readFileSync(new URL("../components/raise/RaiseIncidentForm.tsx", import.meta.url), "utf8");
  assert.equal((form.match(/isAdmin=\{isAdmin\}/g) ?? []).length >= 3, true, "all three checks are given isAdmin");
});
