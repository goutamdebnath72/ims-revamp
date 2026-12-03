// lib/original-choice.test.mjs
// Run: node --test lib/original-choice.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { firstChoiceToStore } from "./original-choice.ts";

test("an incident that already keeps its first choice is left alone", () => {
  assert.equal(firstChoiceToStore({ stored: "NETWORK", current: "INTERNET", earlierCorrections: 1 }), undefined);
});

test("an older incident never corrected before keeps what it holds now as the first choice", () => {
  assert.equal(firstChoiceToStore({ stored: null, current: "NETWORK", earlierCorrections: 0 }), "NETWORK");
});

test("an older incident already corrected before has an unknown first choice: nothing is invented", () => {
  assert.equal(firstChoiceToStore({ stored: null, current: "INTERNET", earlierCorrections: 2 }), undefined);
});

test("a missing current value stores nothing", () => {
  assert.equal(firstChoiceToStore({ stored: null, current: null, earlierCorrections: 0 }), undefined);
});
