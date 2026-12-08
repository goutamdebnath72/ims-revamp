// lib/incident-tone.test.ts
// The one table of status and priority colours (components/incident/incidentTone.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { PRIORITY_STYLE, priorityLevel, statusTone } from "../components/incident/incidentTone";

test("every status has its colour, and the pending-with-a-team states are amber", () => {
  assert.equal(statusTone("New"), "info");
  assert.equal(statusTone("Processed"), "primary");
  assert.equal(statusTone("Resolved"), "success");
  assert.equal(statusTone("Closed"), "neutral");
  assert.equal(statusTone("Pending Telecom Action"), "warning");
  assert.equal(statusTone("Pending ETL Action"), "warning");
});

test("a priority is high, medium or low whatever its case, and anything else reads as low", () => {
  assert.equal(priorityLevel("High"), "high");
  assert.equal(priorityLevel(" medium "), "medium");
  assert.equal(priorityLevel("LOW"), "low");
  assert.equal(priorityLevel(""), "low");
  for (const level of ["high", "medium", "low"] as const) {
    assert.ok(PRIORITY_STYLE[level].text.includes("dark:") && PRIORITY_STYLE[level].dot.length > 0, `${level} has a light and a dark colour`);
  }
});
