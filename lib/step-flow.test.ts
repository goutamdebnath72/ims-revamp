import test from "node:test";
import assert from "node:assert/strict";
import { activeStepIds } from "./step-flow";

const ids = (set: ReadonlySet<string>) => [...set].sort();

test("no step on the screen: none is active", () => {
  assert.deepEqual(ids(activeStepIds([])), []);
});

test("the last step on the screen is the active one, the steps before it are not", () => {
  assert.deepEqual(ids(activeStepIds([{ id: "a" }, { id: "b" }, { id: "c" }])), ["c"]);
  assert.deepEqual(ids(activeStepIds([{ id: "a" }])), ["a"]);
});

test("when the later steps go away the step before becomes the active one again", () => {
  const all = [{ id: "1" }, { id: "2" }, { id: "3" }];
  assert.deepEqual(ids(activeStepIds(all)), ["3"]);
  assert.deepEqual(ids(activeStepIds(all.slice(0, 2))), ["2"]);
  assert.deepEqual(ids(activeStepIds(all.slice(0, 1))), ["1"]);
});

test("steps shown and done together are active together, but only when the last step is one of them", () => {
  const steps = [{ id: "A" }, { id: "B", group: "fix" }, { id: "C", group: "fix" }, { id: "D", group: "fix" }];
  assert.deepEqual(ids(activeStepIds(steps)), ["B", "C", "D"]);
  assert.deepEqual(ids(activeStepIds([...steps, { id: "E" }])), ["E"]);
  assert.deepEqual(ids(activeStepIds(steps.slice(0, 2))), ["B"], "only the members that are on the screen");
});
