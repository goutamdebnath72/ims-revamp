// lib/pagination.test.ts
// The arithmetic of a paged list (lib/pagination.ts). Small issue #1 of the plan: an empty list must not say "Showing 1-0 of 0" or "Page 1 of 0".
import test from "node:test";
import assert from "node:assert/strict";
import { pageSizeChoices, pageWindow, rangeOf } from "./pagination";

test("rangeOf: a middle page, the last short page, and the empty list", () => {
  assert.deepEqual(rangeOf(2, 10, 10, 37), { empty: false, from: 11, to: 20, total: 37 });
  assert.deepEqual(rangeOf(4, 10, 7, 37), { empty: false, from: 31, to: 37, total: 37 });
  assert.deepEqual(rangeOf(1, 10, 0, 0), { empty: true, from: 0, to: 0, total: 0 });
});

test("rangeOf: a page number below 1 is read as page 1, and a page with no rows is empty", () => {
  assert.equal(rangeOf(0, 10, 5, 5).from, 1);
  assert.equal(rangeOf(9, 10, 0, 37).empty, true);
});

test("pageWindow: no pages, few pages, and many pages", () => {
  assert.deepEqual(pageWindow(1, 0), []);
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(3, 5), [1, 2, 3, 4, 5]);
  assert.deepEqual(pageWindow(1, 20), [1, 2, 3, 4, 5, "gap", 20]);
  assert.deepEqual(pageWindow(4, 20), [1, 2, 3, 4, 5, "gap", 20]);
  assert.deepEqual(pageWindow(5, 20), [1, "gap", 4, 5, 6, "gap", 20]);
  assert.deepEqual(pageWindow(10, 20), [1, "gap", 9, 10, 11, "gap", 20]);
  assert.deepEqual(pageWindow(17, 20), [1, "gap", 16, 17, 18, 19, 20]);
  assert.deepEqual(pageWindow(20, 20), [1, "gap", 16, 17, 18, 19, 20]);
});

test("pageWindow: always the same number of slots, always holds the current page, first and last, never repeats a page", () => {
  for (const pages of [8, 9, 20, 57, 300]) {
    for (let now = 1; now <= pages; now++) {
      const w = pageWindow(now, pages);
      assert.equal(w.length, 7, `${now}/${pages}`);
      assert.ok(w.includes(now), `${now}/${pages} holds the current page`);
      assert.equal(w[0], 1);
      assert.equal(w[w.length - 1], pages);
      const nums = w.filter((s): s is number => s !== "gap");
      assert.deepEqual(nums, [...new Set(nums)].sort((a, b) => a - b), `${now}/${pages} ascending, no repeats`);
      assert.ok(!(w[1] === "gap" && w[2] === 2), "a gap never hides nothing");
    }
  }
});

test("pageWindow: a current page outside the range is pulled into it; a wider window is possible", () => {
  assert.ok(pageWindow(99, 20).includes(20));
  assert.ok(pageWindow(-3, 20).includes(1));
  assert.equal(pageWindow(10, 40, 9).length, 9);
});

test("pageSizeChoices: the usual sizes, plus a size that came from the address", () => {
  assert.deepEqual(pageSizeChoices(20), [10, 20, 30, 50]);
  assert.deepEqual(pageSizeChoices(15), [10, 15, 20, 30, 50]);
  assert.deepEqual(pageSizeChoices(NaN), [10, 20, 30, 50]);
});
