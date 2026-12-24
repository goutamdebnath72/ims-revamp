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

test("raised for somebody else, a non-executive's number must be their PAX; an executive's stays the CUG rule", async () => {
  const { otherPersonNumberProblem, OTHER_NEEDS_PAX } = await import("./raise-contact");
  assert.equal(otherPersonNumberProblem(false, true, "42099"), "");
  assert.equal(otherPersonNumberProblem(false, true, "9434791234"), OTHER_NEEDS_PAX, "a non-executive has no CUG of his own");
  assert.equal(otherPersonNumberProblem(false, true, ""), OTHER_NEEDS_PAX);
  assert.equal(otherPersonNumberProblem(false, false, "9434791234"), "", "for himself the old rule: a PAX or an executive's CUG");
  assert.equal(otherPersonNumberProblem(true, true, "9434791234"), "", "an executive: the CUG rule of raise-rules");
});
