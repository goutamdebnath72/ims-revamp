// lib/raise-area-pax.test.ts
// The optional "PAX of the affected area" an executive may give (lib/raise-area-pax.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { areaPaxProblem, areaPaxToKeep, AREA_PAX_CONFIRM_MESSAGE, AREA_PAX_SHAPE_MESSAGE } from "./raise-area-pax";

test("nothing given is fine", () => {
  assert.equal(areaPaxProblem(true, "", false), null);
  assert.equal(areaPaxProblem(true, "   ", undefined), null);
  assert.equal(areaPaxToKeep(true, "", false), null);
});

test("a PAX that is not five digits starting with 4 is refused, confirmed or not", () => {
  for (const bad of ["12345", "4204", "420466", "4204a", "9434791234"]) {
    assert.equal(areaPaxProblem(true, bad, true), AREA_PAX_SHAPE_MESSAGE, bad);
    assert.equal(areaPaxToKeep(true, bad, true), null, bad);
  }
});

test("a good PAX without the confirmation that it works is refused", () => {
  assert.equal(areaPaxProblem(true, "42046", false), AREA_PAX_CONFIRM_MESSAGE);
  assert.equal(areaPaxProblem(true, "42046", "true"), AREA_PAX_CONFIRM_MESSAGE); // only a real true counts
  assert.equal(areaPaxProblem(true, "42046", undefined), AREA_PAX_CONFIRM_MESSAGE);
  assert.equal(areaPaxToKeep(true, "42046", false), null);
});

test("a good, confirmed PAX is kept (trimmed)", () => {
  assert.equal(areaPaxProblem(true, " 42046 ", true), null);
  assert.equal(areaPaxToKeep(true, " 42046 ", true), "42046");
});

test("somebody who is not an executive is never asked and nothing of it is kept", () => {
  assert.equal(areaPaxProblem(false, "garbage", false), null);
  assert.equal(areaPaxToKeep(false, "42046", true), null);
});
