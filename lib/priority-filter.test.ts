// lib/priority-filter.test.ts
// The priority filter as a set (lib/priority-filter.ts): several priorities at once, one press toggles.
import test from "node:test";
import assert from "node:assert/strict";
import { joinPriorities, parsePriorities, priorityPasses, togglePriority } from "./priority-filter";

test("reading a criterion: known priorities only, in low-medium-high order, no repeats", () => {
  assert.deepEqual(parsePriorities("high,low"), ["low", "high"]);
  assert.deepEqual(parsePriorities(" High , HIGH,medium "), ["medium", "high"]);
  for (const v of ["any", "", "urgent", undefined, null]) assert.deepEqual(parsePriorities(v), [], String(v));
});

test("writing a criterion: 'any' when none is lit", () => {
  assert.equal(joinPriorities([]), "any");
  assert.equal(joinPriorities(["high", "low"]), "low,high");
});

test("one press toggles: the first press lights it, the second puts it out, the others stay", () => {
  assert.equal(togglePriority("any", "high"), "high");
  assert.equal(togglePriority("high", "low"), "low,high");
  assert.equal(togglePriority("low,high", "high"), "low");
  assert.equal(togglePriority("low", "low"), "any");
});

test("an incident passes when no priority is lit or its own is among the lit ones", () => {
  assert.ok(priorityPasses("any", "High"));
  assert.ok(priorityPasses("low,high", "High"));
  assert.ok(priorityPasses("low,high", "low"));
  assert.ok(!priorityPasses("low,high", "Medium"));
  assert.ok(!priorityPasses("high", null));
});
