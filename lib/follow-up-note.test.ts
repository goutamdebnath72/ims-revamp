// lib/follow-up-note.test.ts
// The reminder after raising an incident (lib/follow-up-note.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { FOLLOW_UP_MESSAGES, needsFollowUpNote } from "./follow-up-note";

test("it says two things: check the progress, and close it with a comment when resolved", () => {
  assert.equal(FOLLOW_UP_MESSAGES.length, 2);
  assert.match(FOLLOW_UP_MESSAGES[0].text, /who has written what/i);
  assert.match(FOLLOW_UP_MESSAGES[1].title, /close it yourself/i);
});

test("it never names a number of days, and never hints that an admin will close it", () => {
  const all = FOLLOW_UP_MESSAGES.map((m) => `${m.title} ${m.text}`).join(" ");
  assert.doesNotMatch(all, /\d/);
  assert.doesNotMatch(all, /\b(days?|weeks?|automatic\w*|admin will)\b/i);
});

test("people who raise for themselves get it; the admins, who close incidents, do not", () => {
  for (const r of ["standard", "telecom_user", "etl", "network_amc", "biometric_amc", undefined, null]) assert.equal(needsFollowUpNote(r), true, String(r));
  for (const r of ["admin", "sys_admin"]) assert.equal(needsFollowUpNote(r), false, r);
});
