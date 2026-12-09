// lib/raise-contact.test.ts
// The Contact Number prefill (lib/raise-contact.ts): executives get their own CUG from the employee record; everybody else stays empty; a number that breaks the rule is never filled.
import test from "node:test";
import assert from "node:assert/strict";
import { ownContactFor } from "./raise-contact";

test("an executive gets their own CUG number", () => {
  assert.equal(ownContactFor(true, "9434791234"), "9434791234");
  assert.equal(ownContactFor(true, " 9434791234 "), "9434791234", "stray spaces are dropped");
  assert.equal(ownContactFor(true, "9434778966"), "9434778966", "the two executive exceptions count too");
});

test("a non-executive always gets an empty box, even when the record holds a number", () => {
  assert.equal(ownContactFor(false, "9434791234"), "");
  assert.equal(ownContactFor(false, "12345"), "");
});

test("an executive whose record has no valid CUG gets an empty box, never a wrong number", () => {
  for (const v of [null, undefined, "", "12345", "9876543210", "94347912", "94347912345", "abc"]) assert.equal(ownContactFor(true, v), "", String(v));
});
