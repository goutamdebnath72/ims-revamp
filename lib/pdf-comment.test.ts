// Run: node --import ./lib/test-alias.mjs --test lib/pdf-comment.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { plainComment } from "./pdf-comment";

test("a SAP reset's comment has no Markdown marks and no &nbsp;, and the ID and the password are two lines", () => {
  const raw = "SAP Password for user DEBASISH MUKHERJEE (D111086) was reset.\n**ID : D111086 ;&nbsp;&nbsp;&nbsp;New Password : welcome123**";
  assert.equal(plainComment(raw), "SAP Password for user DEBASISH MUKHERJEE (D111086) was reset.\nID : D111086\nNew Password : welcome123");
});

test("an ESS reset reads the same way", () => {
  const raw = "ESS Password for user A B (412222) was reset to the default value.\n**ID : 412222 ;&nbsp;&nbsp;&nbsp;Password : welcome123**";
  assert.equal(plainComment(raw), "ESS Password for user A B (412222) was reset to the default value.\nID : 412222\nPassword : welcome123");
});

test("other Markdown is made plain, and ordinary text is not touched", () => {
  assert.equal(plainComment("Referred to Telecom with tasks:\n* fix the **switch**\n- test it\n\n---\nPlease check `port 5`"), "Referred to Telecom with tasks:\n- fix the switch\n- test it\n\n---\nPlease check port 5");
  assert.equal(plainComment("Call received from A B, at now.\nIssue understood: locked; reset it\nAction planned: reset"), "Call received from A B, at now.\nIssue understood: locked; reset it\nAction planned: reset");
  assert.equal(plainComment(null), "");
});
