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

test("steps shown together: the first one not done yet is active, the question that ends the group comes last", () => {
  const steps = [{ id: "A" }, { id: "B", group: "fix" }, { id: "C", group: "fix" }, { id: "D", group: "fix" }];
  assert.deepEqual(ids(activeStepIds(steps)), ["B"]);
  assert.deepEqual(ids(activeStepIds([...steps, { id: "E" }])), ["E"], "a step after the group takes over");
  assert.deepEqual(ids(activeStepIds(steps.slice(0, 2))), ["B"], "only the members that are on the screen");
});

test("a step of a group goes quiet when it is done and the glow moves on, in whatever order the guides were closed", () => {
  const group = (done: Record<string, boolean>) => ["B", "C", "D"].map((id) => ({ id, group: "fix", done: done[id] }));
  assert.deepEqual(ids(activeStepIds(group({ B: true }))), ["C"]);
  assert.deepEqual(ids(activeStepIds(group({ C: true }))), ["B"], "C first: B is still the one to follow");
  assert.deepEqual(ids(activeStepIds(group({ B: true, C: true }))), ["D"]);
  assert.deepEqual(ids(activeStepIds(group({ B: true, C: true, D: true }))), ["D"], "when all are done, the last of the group stays active");
});
