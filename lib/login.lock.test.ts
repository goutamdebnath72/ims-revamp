// lib/login.lock.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/login.lock.test.ts   (it also runs with `npm test`)
// THE SIGN-IN PAGE IS LOCKED (approved 2026-12-05, when ESS's sign-in page was made to mirror it exactly).
// This records a fingerprint of every class and style of the page (app/login/page.tsx), of its left panel (LoginInfoPanel), of the round card (components/login/, the same files as ESS's src/components/login/) and of the card's stylesheet, neu-login.css.
// The header strip, the Aurora background and the theme switch are shared with the other pages and are not part of it.
// A deliberate change is accepted by pasting the new fingerprint (the failure message prints it) into LOCKED_FINGERPRINT, in the same edit as the change. ESS's sign-in page measures itself against this page: change one and look at the other.

import test from "node:test";
import assert from "node:assert/strict";
import { fingerprintOf } from "dsp-shared/lockFingerprint";

const LOCKED_FINGERPRINT = "f346e5ed8ab29db3"; // renewed 2026-12-24 (4th time: the number centred to the pixel, measured; before: e45a67d7d5afe7dc); (3rd time: less margin round the number; before: c588581001092cfc); (2nd time): the help desk PAX on the left panel is a bigger amber plate with the number only (my request); before: 1324b766c64d066f; before that 54c695e1c07b68b3

const TSX = [
  "app/login/page.tsx",
  "components/LoginInfoPanel.tsx",
  "components/login/LoginInfoDialog.tsx", // the panel's two pop-ups, moved out as a lazy piece on 2026-12-23
]; // the round card itself (NeuLoginCard and its parts, neu-login.css) is locked once, in dsp-shared (src/login/login.lock.selftest.ts)
const CSS_FILES: string[] = [];

test("the sign-in page and its card are exactly as approved", () => {
  const now = fingerprintOf(TSX, { cssFiles: CSS_FILES, withCx: true });
  assert.equal(now, LOCKED_FINGERPRINT, `The sign-in page changed. If that was deliberate, set LOCKED_FINGERPRINT to "${now}" in this file (and check ESS's sign-in page still matches it). Now: ${now}`);
});
