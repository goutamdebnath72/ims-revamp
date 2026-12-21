import test from "node:test";
import assert from "node:assert/strict";
import { pagesAnchor, pagesConclusion, pagesLogLines, pagesQuestionShown, pagesReady, pagesResolved } from "./dsp-pages";
import { PROXY_EXCEPTIONS_VALUE } from "./windows-proxy";
import { parseDescription } from "./raise-journey";

const ok = { pcStarts: true, allAnswered: true, failing: 0, open: 4 };

test("the question is asked only when everything opens", () => {
  assert.equal(pagesQuestionShown(ok), true);
  assert.equal(pagesQuestionShown({ ...ok, failing: 1 }), false, "an item that fails has its own flow");
  assert.equal(pagesQuestionShown({ ...ok, allAnswered: false }), false);
  assert.equal(pagesQuestionShown({ ...ok, pcStarts: false }), false);
  assert.equal(pagesQuestionShown({ ...ok, open: 0 }), false);
});

test("the check ends at 'every page opens', or when the remedy did not help; a remedy that worked ends it with no incident", () => {
  assert.equal(pagesReady("none", ""), true);
  assert.equal(pagesReady("", ""), false);
  for (const a of ["universal", "other"] as const) {
    assert.equal(pagesReady(a, ""), false, "the remedy is still being tried");
    assert.equal(pagesReady(a, "still"), true);
    assert.equal(pagesReady(a, "resolved"), false);
    assert.equal(pagesResolved(a, "resolved"), true);
  }
  assert.equal(pagesResolved("none", "resolved"), false);
});

test("Universal Search: the log names SAPLIFELINE and whether it was downloaded", () => {
  const lines = pagesLogLines("universal", "still", true);
  assert.match(lines[0], /Universal Search/);
  assert.match(lines[1], /SAPLIFELINE/);
  assert.match(lines[1], /downloaded: Yes/);
  assert.match(lines[1], /still does not open/);
  assert.match(pagesLogLines("universal", "still", false)[1], /downloaded: No/);
});

test("another page: the log names the history and the proxy list", () => {
  const lines = pagesLogLines("other", "still", false);
  assert.equal(lines.length, 3);
  assert.match(lines[1], /History Cleared/);
  assert.ok(lines[2].includes(PROXY_EXCEPTIONS_VALUE));
});

test("the log is read back by the journey view as numbered steps with their labels", () => {
  const steps = [...pagesLogLines("universal", "still", true), pagesConclusion("universal")].map((l, i) => `${i + 1}. ${l}`);
  const parsed = parseDescription(["my words", "", "=== Guided Connectivity Self-Check (Sequential Log) ===", ...steps].join("\n"));
  assert.equal(parsed.checks.length, 1);
  assert.equal(parsed.checks[0].steps[0].label, "dsp.com Pages Checked");
  assert.equal(parsed.checks[0].steps[1].label, "SAPLIFELINE Run");
  assert.equal(parsed.checks[0].steps[2].label, "Final Confirmation");
});

test("the page returns to the step that glows", () => {
  const none = { historySeen: false, proxySeen: false, downloaded: false };
  assert.equal(pagesAnchor("", none), "raise-anchor-dsp-pages");
  assert.equal(pagesAnchor("none", none), "raise-anchor-dsp-pages");
  assert.equal(pagesAnchor("other", none), "raise-anchor-dsp-pages-history");
  assert.equal(pagesAnchor("other", { ...none, historySeen: true }), "raise-anchor-dsp-pages-proxy");
  assert.equal(pagesAnchor("other", { ...none, historySeen: true, proxySeen: true }), "raise-anchor-dsp-pages-result");
  assert.equal(pagesAnchor("universal", none), "raise-anchor-dsp-pages-lifeline");
  assert.equal(pagesAnchor("universal", { ...none, downloaded: true }), "raise-anchor-dsp-pages-result");
});
