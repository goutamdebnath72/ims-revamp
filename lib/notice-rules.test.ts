// lib/notice-rules.test.ts
// The rules of the corner messages (lib/notice-rules.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { NOTICE_MS, NOTICE_TONES, noticeKey, noticeRole, toneOf } from "./notice-rules";

test("the more serious the message, the longer it stays", () => {
  const order = ["success", "info", "warning", "error"] as const;
  for (let i = 1; i < order.length; i++) assert.ok(NOTICE_MS[order[i]] > NOTICE_MS[order[i - 1]], order[i]);
});

test("errors and warnings interrupt a screen reader, the others wait", () => {
  assert.deepEqual(NOTICE_TONES.map(noticeRole), ["status", "status", "alert", "alert"]);
});

test("an unknown tone becomes success instead of breaking the screen", () => {
  assert.equal(toneOf("error"), "error");
  assert.equal(toneOf("bogus"), "success");
  assert.equal(toneOf(undefined), "success");
});

test("two messages are the same when tone, title and text match, ignoring edge spaces", () => {
  assert.equal(noticeKey("info", " A ", "b "), noticeKey("info", "A", " b"));
  assert.notEqual(noticeKey("info", "A", "b"), noticeKey("error", "A", "b"));
  assert.equal(noticeKey("info", undefined, "b"), noticeKey("info", "", "b"));
});
