// Run: node --import ./lib/test-alias.mjs --test lib/pdf-comment.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { commentLines, plainComment } from "./pdf-comment";

test("a SAP reset's comment has no Markdown marks and no &nbsp;, and the ID and the password are two bold lines", () => {
  const raw = "SAP Password for user DEBASISH MUKHERJEE (D111086) was reset.\n**ID : D111086 ;&nbsp;&nbsp;&nbsp;New Password : welcome123**";
  assert.deepEqual(commentLines(raw), [
    { text: "SAP Password for user DEBASISH MUKHERJEE (D111086) was reset.", bold: false },
    { text: "ID : D111086", bold: true },
    { text: "New Password : welcome123", bold: true },
  ]);
  assert.equal(plainComment(raw), "SAP Password for user DEBASISH MUKHERJEE (D111086) was reset.\nID : D111086\nNew Password : welcome123");
});

test("an ESS reset reads the same way", () => {
  const raw = "ESS Password for user A B (412222) was reset to the default value.\n**ID : 412222 ;&nbsp;&nbsp;&nbsp;Password : welcome123**";
  assert.equal(plainComment(raw), "ESS Password for user A B (412222) was reset to the default value.\nID : 412222\nPassword : welcome123");
  assert.deepEqual(commentLines(raw).map((l) => l.bold), [false, true, true]);
});

test("other Markdown is made plain, a bold part inside a line is not a bold line, and ordinary text is not touched", () => {
  assert.equal(plainComment("Referred to Telecom with tasks:\n* fix the **switch**\n- test it\n\n---\nPlease check `port 5`"), "Referred to Telecom with tasks:\n- fix the switch\n- test it\n\n---\nPlease check port 5");
  assert.equal(commentLines("fix the **switch** now")[0].bold, false);
  assert.equal(plainComment("Call received from A B, at now.\nIssue understood: locked; reset it\nAction planned: reset"), "Call received from A B, at now.\nIssue understood: locked; reset it\nAction planned: reset");
  assert.equal(plainComment(null), "");
});
