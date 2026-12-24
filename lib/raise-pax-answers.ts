// lib/raise-pax-answers.ts
//
// THE TWO QUESTIONS UNDER A PAX NUMBER (owner, 2026-12-23; they replace the old tick "this PAX is listed in the PAX directory", which nobody could answer). A non-executive who types a department PAX as the Contact Number says, with two yes/no sliders (green yes, red no; the second appears only after he has said the PAX is active):
//   1. "Is the PAX active?": the telephone on this number works. REQUIRED, like the second: a person who knows his PAX is dead must give another number (owner, 2026-12-23). The active PAX is also RECORDED as a sighting at the place (lib/raise-pax.ts: offered to the next person once seen on enough days, compared with the master directory on the PAX check page). A number that is already on offer for the place starts as yes.
//   2. "Are you available to take a call from C&IT on this number?": C&IT calls this number to solve the incident. Asked of the person himself when he raises it for himself, or of the RAISER on behalf of the person it is about, for ANY number he gives (a PAX, or the CUG of a relevant executive), and, like the first, it can NEVER be answered "no": a person who will not be at that number must give another one where he will be (zero compromise; the form will not submit and the server refuses). When the incident is raised for somebody else the number is that person's own (lib/raise-contact.ts otherPersonNumberProblem), and the raiser answers for them.
// Both answers go with the incident, as one line in its description ("Contact PAX: ..."), which the incident page shows to the administrator (lib/raise-journey.ts parseContactPax). A slider left unanswered counts as not answered, and blocks the Submit like a "No".
//   - Asked only of a non-executive (an executive gives a CUG), and only for a 5-digit PAX.
//   - An answer belongs to the number it was given for: change the number and it is gone (the form keeps the number with the answer).
// Pure, shared by the form and the server's decision (the server records a sighting only when the form says the PAX is active); guarded by lib/raise-pax-answers.test.ts.
import { DEPT_PAX_REGEX, isValidContactNumber } from "./raise-rules";
import { parseContactPax, parseDescription } from "./raise-journey";
import { cleanPlace } from "./raise-location";

const clean = (v: unknown): string => String(v ?? "").trim();

/** What the person chose with the two sliders, each for the number it was given for (yes or no). Nothing yet: not answered. */
export interface PaxAnswers {
  active: { pax: string; yes: boolean } | null;
  available: { pax: string; yes: boolean } | null;
}
export const NO_PAX_ANSWERS: PaxAnswers = { active: null, available: null };

/** What a slider shows: "yes", "no", or "" while the person has not answered (the slider then shows no thumb). */
export type Choice = "yes" | "no" | "";

/** Is "Is the PAX active?" asked? A non-executive, and a typed 5-digit department PAX. */
export function askActive(isExecutive: boolean, contactNumber: unknown): boolean {
  return !isExecutive && DEPT_PAX_REGEX.test(clean(contactNumber));
}

/** Is "Are you available to take a call from C&IT on this number?" asked? A non-executive raising for himself, with a valid number (a PAX, or the CUG of a relevant executive); and ALWAYS when the incident is raised for somebody else (owner, 2026-12-23): then the RAISER confirms that the person it is about, executive or not, will be available at the number. An executive raising for himself is not asked: it is his own CUG. */
export function askAvailable(isExecutive: boolean, contactNumber: unknown, forOther: boolean): boolean {
  return (forOther || !isExecutive) && isValidContactNumber(clean(contactNumber), isExecutive);
}

/** Is any question asked (does the box of sliders show)? */
export function askPaxQuestions(isExecutive: boolean, contactNumber: unknown, forOther = false): boolean {
  return askActive(isExecutive, contactNumber) || askAvailable(isExecutive, contactNumber, forOther);
}

/** The answer to "is the PAX active?" for exactly this number; before he has answered, a number already on offer for the place counts as yes. */
export function activeChoice(answers: PaxAnswers, contactNumber: unknown, offered: readonly string[]): Choice {
  const pax = clean(contactNumber);
  if (answers.active?.pax === pax) return answers.active.yes ? "yes" : "no";
  return offered.includes(pax) ? "yes" : "";
}

/** The answer to "are you available?" for exactly this number. */
export function availableChoice(answers: PaxAnswers, contactNumber: unknown): Choice {
  const pax = clean(contactNumber);
  return answers.available?.pax === pax ? (answers.available.yes ? "yes" : "no") : "";
}

/** The second question comes after the first: for a PAX only once he has said it is active; for a CUG at once. */
export function showAvailableQuestion(isExecutive: boolean, contactNumber: unknown, forOther: boolean, answers: PaxAnswers, offered: readonly string[]): boolean {
  if (!askAvailable(isExecutive, contactNumber, forOther)) return false;
  return !askActive(isExecutive, contactNumber) || activeChoice(answers, contactNumber, offered) === "yes";
}

export const paxIsActive = (answers: PaxAnswers, contactNumber: unknown, offered: readonly string[]): boolean => activeChoice(answers, contactNumber, offered) === "yes";
export const paxIsAvailable = (answers: PaxAnswers, contactNumber: unknown): boolean => availableChoice(answers, contactNumber) === "yes";

/** Is the number to be recorded as listed (a sighting)? It must be an active department PAX of a non-executive, with a place to list it under. */
export function paxIsListed(isExecutive: boolean, contactNumber: unknown, location: unknown, offered: readonly string[], answers: PaxAnswers): boolean {
  if (!askActive(isExecutive, contactNumber) || cleanPlace(location) === "") return false;
  return paxIsActive(answers, contactNumber, offered);
}

const YES_NO = (v: boolean) => (v ? "Yes" : "No");
const label = (n: string) => (DEPT_PAX_REGEX.test(n) ? "PAX" : "CUG");

/** The two things a person may not say (owner, 2026-12-23, zero compromise): "I will not be available at this number" and "this PAX is dead". A person who knows his PAX is dead, or that he will not be at the number, must give another one that works and where he will be. */
export const NOT_AVAILABLE_PROBLEM = "You must be available at this number to talk with C&IT. If you will not be, give another PAX (or the CUG number of a relevant executive) where you will be.";
export const NOT_ACTIVE_PROBLEM = "This PAX must be working. If it is dead, give another PAX (or the CUG number of a relevant executive) that works.";

export interface ContactAnswerProblems { active: string; available: string }

/** What is wrong with the two answers, on the form (what he ticked). "" for each question that is fine or not asked. */
export function contactAnswerProblems(isExecutive: boolean, contactNumber: unknown, answers: PaxAnswers, offered: readonly string[], forOther: boolean): ContactAnswerProblems {
  return {
    active: askActive(isExecutive, contactNumber) && !paxIsActive(answers, contactNumber, offered) ? NOT_ACTIVE_PROBLEM : "",
    available: askAvailable(isExecutive, contactNumber, forOther) && !paxIsAvailable(answers, contactNumber) ? NOT_AVAILABLE_PROBLEM : "",
  };
}

/** The server's side of the same rules: the incident's own description must carry "Yes" for every question that is asked (the form wrote the line, contactPaxLine). The first problem, or "". */
export function contactAnswerProblemInDescription(isExecutive: boolean, contactNumber: unknown, description: unknown, forOther: boolean): string {
  const said = parseContactPax(parseDescription(String(description ?? "")).contactPax);
  if (askActive(isExecutive, contactNumber) && said.active !== "Yes") return NOT_ACTIVE_PROBLEM;
  if (askAvailable(isExecutive, contactNumber, forOther) && said.available !== "Yes") return NOT_AVAILABLE_PROBLEM;
  return "";
}

/** The line that carries the answers in the incident's description, or "" when no question was asked. */
export function contactPaxLine(isExecutive: boolean, contactNumber: unknown, offered: readonly string[], answers: PaxAnswers, forOther: boolean): string {
  const active = askActive(isExecutive, contactNumber);
  const available = askAvailable(isExecutive, contactNumber, forOther);
  if (!active && !available) return "";
  const n = clean(contactNumber);
  const parts = [`${label(n)} ${n}`];
  if (active) parts.push(`PAX Active: ${YES_NO(paxIsActive(answers, contactNumber, offered))}`);
  if (available) parts.push(`Available For C&IT Call: ${YES_NO(paxIsAvailable(answers, contactNumber))}`);
  return `Contact PAX: ${parts.join(" | ")}`;
}
