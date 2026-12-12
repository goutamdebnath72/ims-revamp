// Run: node --import ./lib/test-alias.mjs --test lib/grammar.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { applyReplacement, cleanMatches, issueAt, segments, shiftIssues, type GrammarIssue } from "./grammar";

const m = (offset: number, length: number, extra: Record<string, unknown> = {}) => ({ offset, length, message: "msg", replacements: [{ value: "fix" }], rule: { id: "X", issueType: "grammar", category: { id: "GRAMMAR" } }, ...extra });
const spell = { rule: { id: "MORFOLOGIK_RULE_EN_GB", issueType: "misspelling", category: { id: "TYPOS" } } };

test("matches become issues; plant words, numbers and mid-sentence names are not spelling mistakes", () => {
  const text = "The PAX is not wrking at SW12 near Ojha and teh switch";
  const at = (w: string) => ({ o: text.indexOf(w), n: w.length });
  const raw = ["PAX", "wrking", "SW12", "Ojha", "teh"].map((w) => m(at(w).o, at(w).n, spell));
  const issues = cleanMatches(raw, text);
  assert.deepEqual(issues.map((i) => i.word), ["wrking", "teh"], "PAX, SW12 and Ojha are skipped");
  assert.ok(issues.every((i) => i.kind === "spelling"));
});

test("a grammar match is kept even for a capital word, bad ranges are dropped, suggestions are limited", () => {
  const text = "He go to site.";
  const issues = cleanMatches([m(3, 2, { replacements: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: `go${n}` })) }), m(99, 4), m(-1, 2), { offset: "a" }], text);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].kind, "grammar");
  assert.equal(issues[0].replacements.length, 5);
  assert.deepEqual(cleanMatches("nonsense", text), []);
});

test("a name at the start of a sentence is still checked", () => {
  const issues = cleanMatches([m(0, 4, spell)], "Teh switch is down");
  assert.equal(issues.length, 1);
});

test("overlapping underlines are cut to the first", () => {
  assert.equal(cleanMatches([m(0, 5), m(3, 4)], "abcdefghij").length, 1);
});

const issue = (offset: number, length: number): GrammarIssue => ({ offset, length, kind: "grammar", message: "", replacements: [], word: "x".repeat(length) });

test("underlines stay in place while the person types", () => {
  const old = "one two three four";
  const issues = [issue(4, 3), issue(14, 4)];
  // typing before both
  let next = shiftIssues(issues, old, "XX" + old);
  assert.deepEqual(next.map((i) => i.offset), [6, 16]);
  // typing between them
  next = shiftIssues(issues, old, "one two, three four".replace("two,", "two,"));
  assert.deepEqual(next.map((i) => i.offset), [4, 15]);
  // editing inside the first
  next = shiftIssues(issues, old, "one twxo three four");
  assert.deepEqual(next.map((i) => i.offset), [15]);
  // nothing changed
  assert.deepEqual(shiftIssues(issues, old, old), issues);
});

test("a suggestion replaces the words; the pieces and the caret lookup", () => {
  const text = "this is wrng ok";
  assert.equal(applyReplacement(text, { offset: 8, length: 4 }, "wrong"), "this is wrong ok");
  const parts = segments(text, [issue(8, 4)]);
  assert.deepEqual(parts.map((p) => p.text), ["this is ", "wrng", " ok"]);
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.ok(issueAt([issue(8, 4)], 10));
  assert.equal(issueAt([issue(8, 4)], 3), undefined);
});
