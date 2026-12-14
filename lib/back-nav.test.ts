// lib/back-nav.test.ts
// Where the back button goes (lib/back-nav.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { backTarget, canGoBackInApp, noteNavigation, pageBefore, resetBackNav, type NavigationLike } from "./back-nav";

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

function fakeNav(urls: string[], at: number): NavigationLike {
  return { currentEntry: { index: at }, entries: () => urls.map((url) => ({ url })) };
}
const SITE = "https://ims.example";

test("the browser's own history: a page of the app before this one can be gone back to", () => {
  assert.equal(pageBefore(fakeNav([`${SITE}/`, `${SITE}/raise`], 1), `${SITE}/raise`), true);
});

test("the first entry of a tab has nothing before it, even when the layout saw two addresses (a page that replaced itself)", () => {
  assert.equal(pageBefore(fakeNav([`${SITE}/raise`], 0), `${SITE}/raise`), false);
  assert.equal(pageBefore({ currentEntry: null, entries: () => [] }, `${SITE}/raise`), false);
});

test("an entry that is another site, the sign-in page, a redirecting route or the same address is not a page to go back to", () => {
  const here = `${SITE}/raise`;
  assert.equal(pageBefore(fakeNav(["https://intranet.example/", here], 1), here), false);
  assert.equal(pageBefore(fakeNav([`${SITE}/login`, here], 1), here), false);
  assert.equal(pageBefore(fakeNav([`${SITE}/enter?code=1`, here], 1), here), false);
  assert.equal(pageBefore(fakeNav([`${SITE}/api/x`, here], 1), here), false);
  assert.equal(pageBefore(fakeNav([here, here], 1), here), false);
  assert.equal(pageBefore(fakeNav([`${SITE}/raise?resume=1`, here], 1), here), true, "a different address of the same page still changes what is shown");
  assert.equal(pageBefore(fakeNav([null as unknown as string, here], 1), here), false);
});
