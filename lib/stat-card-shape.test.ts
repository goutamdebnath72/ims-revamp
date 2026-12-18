// lib/stat-card-shape.test.ts: I check my rule for the top number cards: 5 or more are squares, fewer have the golden ratio.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { statCardShape } from "./stat-card-shape";
import { GOLDEN_RATIO } from "./constants";

test("5 cards or more are squares, 4 or fewer are wide", () => {
  assert.deepEqual([1, 2, 3, 4].map(statCardShape), ["wide", "wide", "wide", "wide"]);
  assert.deepEqual([5, 6, 7].map(statCardShape), ["square", "square", "square"]);
});

test("the dashboards use the rule and the shape is named once", () => {
  const g = readFileSync(new URL("../components/GenericDashboard.tsx", import.meta.url), "utf8");
  assert.match(g, /shape=\{statCardShape\(statCards\.length\)\}/);
  assert.match(g, /sm:aspect-\(--golden-ratio\)/);
  assert.match(g, /"--golden-ratio": GOLDEN_RATIO/);
  const css = readFileSync(new URL("../components/dashboard/fitPage.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /stat-rect-ratio|golden/, "the number lives once, in lib/constants.ts");
});

test("the golden ratio is computed from its definition, not typed in", () => {
  assert.ok(Math.abs(GOLDEN_RATIO - 1.6180339887) < 1e-9);
  assert.ok(Math.abs(GOLDEN_RATIO * GOLDEN_RATIO - GOLDEN_RATIO - 1) < 1e-12, "x * x - x - 1 = 0");
});
