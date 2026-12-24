// lib/raise-pax-answers.test.ts : the two sliders under a typed number (Is the PAX active? Are you available to take a call from C&IT?) and what they decide. A "no" to either is never allowed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NOT_ACTIVE_PROBLEM, NOT_AVAILABLE_PROBLEM, NO_PAX_ANSWERS, activeChoice, askActive, askAvailable, askPaxQuestions, availableChoice, contactAnswerProblemInDescription, contactAnswerProblems, contactPaxLine, paxIsListed, showAvailableQuestion, type PaxAnswers } from "./raise-pax-answers";

const offered = ["42046"];
const yes = (pax: string) => ({ pax, yes: true });
const no = (pax: string) => ({ pax, yes: false });

test("'active' is asked only for a typed 5-digit PAX of a non-executive", () => {
  assert.equal(askActive(false, "42099"), true);
  assert.equal(askActive(false, "42046"), true, "also a number that is on offer");
  assert.equal(askActive(true, "42099"), false, "an executive gives a CUG");
  assert.equal(askActive(false, "9434791234"), false, "a CUG is not a PAX");
  assert.equal(askActive(false, "4209"), false, "not yet a PAX");
});

test("'available' is asked for any valid number a non-executive gives for himself, and always when it is raised for somebody else", () => {
  assert.equal(askAvailable(false, "42099", false), true);
  assert.equal(askAvailable(false, "9434791234", false), true, "the CUG of a relevant executive");
  assert.equal(askAvailable(true, "9434791234", false), false, "an executive gives his own CUG");
  assert.equal(askAvailable(false, "420", false), false, "not a number yet");
  assert.equal(askAvailable(false, "42099", true), true, "raised for a non-executive: the raiser confirms for them");
  assert.equal(askAvailable(true, "9434791234", true), true, "raised for an executive: the raiser confirms for them too");
  assert.equal(askAvailable(true, "42099", true), false, "an executive's number must be a CUG");
  assert.equal(askPaxQuestions(false, "9434791234"), true);
  assert.equal(askPaxQuestions(true, "9434791234", true), true);
  assert.equal(askPaxQuestions(true, "9434791234"), false);
});

test("the sliders start unanswered (a PAX on offer starts as yes); an answer belongs to the number it was given for", () => {
  assert.equal(activeChoice(NO_PAX_ANSWERS, "42046", offered), "yes");
  assert.equal(activeChoice(NO_PAX_ANSWERS, "42099", offered), "");
  assert.equal(activeChoice({ active: yes("42099"), available: null }, "42099", offered), "yes");
  assert.equal(activeChoice({ active: no("42046"), available: null }, "42046", offered), "no", "said no to an offered number");
  assert.equal(activeChoice({ active: yes("42099"), available: null }, "42098", offered), "", "the number changed after the answer");
  assert.equal(availableChoice({ active: null, available: yes("42099") }, "42099"), "yes");
  assert.equal(availableChoice({ active: null, available: no("42099") }, "42099"), "no");
  assert.equal(availableChoice({ active: null, available: yes("42099") }, "42098"), "");
});

test("the second question appears only after the first is answered yes (a CUG has no first question)", () => {
  const ask = (n: string, a: PaxAnswers) => showAvailableQuestion(false, n, false, a, offered);
  assert.equal(ask("42099", NO_PAX_ANSWERS), false, "not answered yet");
  assert.equal(ask("42099", { active: no("42099"), available: null }), false, "a dead PAX: he gives another number");
  assert.equal(ask("42099", { active: yes("42099"), available: null }), true);
  assert.equal(ask("42046", NO_PAX_ANSWERS), true, "a PAX on offer starts as yes");
  assert.equal(ask("9434791234", NO_PAX_ANSWERS), true, "a CUG: at once");
  assert.equal(showAvailableQuestion(false, "42099", true, { active: yes("42099"), available: null }, offered), true, "raised for somebody else: the same order, the raiser answers");
  assert.equal(showAvailableQuestion(true, "9434791234", true, NO_PAX_ANSWERS, offered), true, "for an executive there is no first question");
});

test("a number is recorded as listed only when it is said to be active, a non-executive's, and has a place", () => {
  assert.equal(paxIsListed(false, "42046", "BF", offered, NO_PAX_ANSWERS), true);
  assert.equal(paxIsListed(false, "42099", "BF", offered, { active: yes("42099"), available: null }), true);
  assert.equal(paxIsListed(false, "42099", "BF", offered, NO_PAX_ANSWERS), false, "not answered");
  assert.equal(paxIsListed(false, "42099", "", offered, { active: yes("42099"), available: null }), false, "no place to list it under");
  assert.equal(paxIsListed(true, "42046", "BF", offered, NO_PAX_ANSWERS), false);
  assert.equal(paxIsListed(false, "9434791234", "BF", offered, NO_PAX_ANSWERS), false, "a CUG is not a PAX");
});

test("ZERO COMPROMISE: a dead PAX, or a person who will not be at the number, cannot submit; he gives another number", () => {
  const both: PaxAnswers = { active: yes("42099"), available: yes("42099") };
  assert.deepEqual(contactAnswerProblems(false, "42099", both, offered, false), { active: "", available: "" });
  assert.equal(contactAnswerProblems(false, "42099", NO_PAX_ANSWERS, offered, false).active, NOT_ACTIVE_PROBLEM, "not answered counts like a no");
  assert.equal(contactAnswerProblems(false, "42099", { active: no("42099"), available: yes("42099") }, offered, false).active, NOT_ACTIVE_PROBLEM);
  assert.equal(contactAnswerProblems(false, "42099", { active: yes("42099"), available: no("42099") }, offered, false).available, NOT_AVAILABLE_PROBLEM);
  assert.equal(contactAnswerProblems(false, "42098", both, offered, false).active, NOT_ACTIVE_PROBLEM, "the number changed after the answers");
  assert.equal(contactAnswerProblems(false, "9434791234", { active: null, available: yes("9434791234") }, offered, false).available, "", "a CUG needs only the second answer");
  assert.equal(contactAnswerProblems(false, "42099", { active: yes("42099"), available: null }, offered, true).available, NOT_AVAILABLE_PROBLEM, "raised for somebody else the raiser must confirm it too");
  assert.deepEqual(contactAnswerProblems(true, "9434791234", NO_PAX_ANSWERS, offered, false), { active: "", available: "" }, "an executive gives his own CUG");
  assert.equal(contactAnswerProblems(true, "9434791234", NO_PAX_ANSWERS, offered, true).available, NOT_AVAILABLE_PROBLEM, "raised for an executive: confirmed by the raiser");
  assert.match(NOT_AVAILABLE_PROBLEM, /another PAX \(or the CUG number of a relevant executive\)/);
  assert.match(NOT_ACTIVE_PROBLEM, /another PAX \(or the CUG number of a relevant executive\)/);
});

test("the server reads the same answers from the incident's own text", () => {
  const line = (a: string, v: string) => `It is slow.\n\nContact PAX: PAX 42099 | PAX Active: ${a} | Available For C&IT Call: ${v}`;
  assert.equal(contactAnswerProblemInDescription(false, "42099", line("Yes", "Yes"), false), "");
  assert.equal(contactAnswerProblemInDescription(false, "42099", line("No", "Yes"), false), NOT_ACTIVE_PROBLEM);
  assert.equal(contactAnswerProblemInDescription(false, "42099", line("Yes", "No"), false), NOT_AVAILABLE_PROBLEM);
  assert.equal(contactAnswerProblemInDescription(false, "42099", "It is slow.", false), NOT_ACTIVE_PROBLEM, "a call that leaves the line out is refused too");
  assert.equal(contactAnswerProblemInDescription(false, "42099", line("Yes", "Yes"), true), "", "raised for somebody else: the same two answers");
  assert.equal(contactAnswerProblemInDescription(false, "42099", "Contact PAX: PAX 42099 | PAX Active: Yes", true), NOT_AVAILABLE_PROBLEM, "the raiser must confirm the person's availability");
  assert.equal(contactAnswerProblemInDescription(true, "9434791234", "It is slow.", false), "", "an executive's own CUG");
  assert.equal(contactAnswerProblemInDescription(true, "9434791234", "It is slow.", true), NOT_AVAILABLE_PROBLEM, "raised for an executive: confirmed by the raiser");
});

test("the answers travel in one line of the description; for a CUG only 'available'", () => {
  const a: PaxAnswers = { active: yes("42099"), available: yes("42099") };
  assert.equal(contactPaxLine(false, "42099", offered, a, false), "Contact PAX: PAX 42099 | PAX Active: Yes | Available For C&IT Call: Yes");
  assert.equal(contactPaxLine(false, "42099", offered, a, true), "Contact PAX: PAX 42099 | PAX Active: Yes | Available For C&IT Call: Yes", "for somebody else too");
  assert.equal(contactPaxLine(false, "9434791234", offered, { active: null, available: yes("9434791234") }, false), "Contact PAX: CUG 9434791234 | Available For C&IT Call: Yes");
  assert.equal(contactPaxLine(true, "9434791234", offered, { active: null, available: yes("9434791234") }, true), "Contact PAX: CUG 9434791234 | Available For C&IT Call: Yes", "for an executive somebody raised it for");
  assert.equal(contactPaxLine(true, "9434791234", offered, a, false), "", "an executive for himself: nothing asked");
  assert.equal(contactPaxLine(false, "42099", offered, NO_PAX_ANSWERS, false), "Contact PAX: PAX 42099 | PAX Active: No | Available For C&IT Call: No", "not answered is written as No, and the form will not submit it");
});

test("the server enforces both rules before it creates anything", () => {
  const route = readFileSync(join(process.cwd(), "app", "api", "incidents", "route.ts"), "utf8");
  assert.match(route, /otherPersonNumberProblem\(subjectIsExecutive, subject\.other, formData\.contactNumber\)/);
  assert.match(route, /contactAnswerProblemInDescription\(subjectIsExecutive, formData\.contactNumber, formData\.description, Boolean\(subject\.other\)\)/);
  assert.ok(route.indexOf("contactAnswerProblemInDescription(") < route.indexOf("await createIncident"), "refused before the incident exists");
});
