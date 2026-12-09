// lib/follow-up-note.test.ts
// The reminder after raising an incident (lib/follow-up-note.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { FOLLOW_UP_MESSAGES, needsFollowUpNote } from "./follow-up-note";

test("it says two things: check the progress, and close it with a comment when resolved", () => {
  assert.equal(FOLLOW_UP_MESSAGES.length, 2);
  assert.match(FOLLOW_UP_MESSAGES[0].text, /comment/i);
  assert.match(FOLLOW_UP_MESSAGES[1].text, /close it yourself/i);
});

test("people who raise for themselves get it; the admins, who close incidents, do not", () => {
  for (const r of ["standard", "telecom_user", "etl", "network_amc", "biometric_amc", undefined, null]) assert.equal(needsFollowUpNote(r), true, String(r));
  for (const r of ["admin", "sys_admin"]) assert.equal(needsFollowUpNote(r), false, r);
});
