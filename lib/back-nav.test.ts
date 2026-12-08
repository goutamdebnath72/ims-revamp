// lib/back-nav.test.ts
// Where the back button goes (lib/back-nav.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { backTarget, canGoBackInApp, noteNavigation, resetBackNav } from "./back-nav";

test("a fresh tab (a pasted link, a bookmark, a reload) has nothing to go back to: the fallback page is used", () => {
  resetBackNav();
  assert.equal(canGoBackInApp(), false);
  assert.equal(backTarget("/search"), "/search");
  noteNavigation("/incidents/20251207-FA0");
  assert.equal(backTarget("/search"), "/search", "the first page shown is not a page to go back to");
});

test("after a second, different page the browser's history is used", () => {
  resetBackNav();
  noteNavigation("/");
  noteNavigation("/incidents/1");
  assert.equal(canGoBackInApp(), true);
  assert.equal(backTarget("/search"), "history");
});

test("the same address reported twice (a re-render) is not a navigation", () => {
  resetBackNav();
  noteNavigation("/search");
  noteNavigation("/search");
  assert.equal(canGoBackInApp(), false);
});
