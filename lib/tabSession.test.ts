// Run: node --import ./lib/test-alias.mjs --test lib/tabSession.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { isInteractiveReload } from "./tabSession";

test("a reload counts when the old page went away just before the new navigation began, however slowly the new page then loads", () => {
  // the old page left at t=1000 and the reload began at t=1100: a reload, even if the page needed 6 more seconds to arrive
  assert.equal(isInteractiveReload("reload", 1000, 1100), true);
  assert.equal(isInteractiveReload("reload", 1000, 5000), true, "exactly the grace is still a reload");
});

test("a page that began long after the old one left is a restored session, not a reload; and only the browser's own 'reload' counts", () => {
  assert.equal(isInteractiveReload("reload", 1000, 5001), false);
  assert.equal(isInteractiveReload("navigate", 1000, 1100), false);
  assert.equal(isInteractiveReload("back_forward", 1000, 1100), false);
});

test("a full-page jump from another IMS page (the browser's fall-back when a soft page change fails on a slow server) keeps the person signed in, however long the new page took", () => {
  // the old page left at t=40000 (when the slow answer arrived); I began the jump at t=15000, 25 seconds earlier
  assert.equal(isInteractiveReload("navigate", 40000, 15000, true), true);
  assert.equal(isInteractiveReload("navigate", 1000, 1100, true), true);
});

test("a reopened closed tab or a restored session (no IMS page before it, or a long gap) is still signed out", () => {
  assert.equal(isInteractiveReload("navigate", 1000, 1100, false), false, "no IMS page came before");
  assert.equal(isInteractiveReload("navigate", 1000, 5001, true), false, "long gap");
  assert.equal(isInteractiveReload("back_forward", 1000, 1100, true), false);
});
