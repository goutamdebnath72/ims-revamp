// lib/pie-geometry.test.ts
// How big the pie is (lib/pie-geometry.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { labelSpot, LABEL_GAP_REM, MIN_RADIUS_REM, pieRadiusPx, LABEL_SIDE_REM, LABEL_VERTICAL_REM, LEGEND_REM } from "./pie-geometry";

test("a wide, short box is limited by its height; a tall, narrow one by its width", () => {
  const rem = 16;
  assert.equal(pieRadiusPx(1000, 300, rem), (300 - LEGEND_REM * rem) / 2 - LABEL_VERTICAL_REM * rem);
  assert.equal(pieRadiusPx(300, 1000, rem), 150 - LABEL_SIDE_REM * rem);
});

test("the pie grows with the box and with the page's rem, in the same proportion", () => {
  assert.ok(pieRadiusPx(1000, 400, 16) > pieRadiusPx(1000, 300, 16));
  assert.ok(Math.abs(pieRadiusPx(2000, 800, 32) - 2 * pieRadiusPx(1000, 400, 16)) < 1e-9, "double the box and double the rem: double the radius");
});

test("a tiny box still draws a pie of the least size", () => {
  assert.equal(pieRadiusPx(50, 50, 16), MIN_RADIUS_REM * 16);
});

test("a label sits just outside the rim, on the side of its slice", () => {
  const right = labelSpot(100, 100, 50, 0, 16);
  assert.equal(right.anchor, "start"); assert.equal(Math.round(right.x), Math.round(100 + 50 + LABEL_GAP_REM * 16)); assert.equal(Math.round(right.y), 100);
  assert.equal(labelSpot(100, 100, 50, 180, 16).anchor, "end");
  const top = labelSpot(100, 100, 50, 90, 16);
  assert.equal(top.anchor, "middle"); assert.ok(top.y < 100 - 50, "the library measures angles counter-clockwise, so 90 degrees is the top");
});
