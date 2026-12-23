// lib/field-report.ts
//
// THE REPORT OF A JOB, and the three wording rules that go with it (the owner, 2026-12-12; this IMS is audited by the ISO 9001 team every year). Pure: no screen, no database.
//
//  1. A JOB IS NEVER REPORTED AS JUST "SOLVED". Whoever attended it (the Network vendor, the Biometric vendor, Telecom, ETL, and an admin or super-admin too) files a REPORT with three things:
//       - the issue found,
//       - the outcome: a solution was provided, or it could not be provided,
//       - the details of that outcome: the solution provided, or why none could be provided (usually because it is beyond the team's scope: the admin then refers the incident to Telecom or ETL).
//     It is one entry of the audit trail whose action is "Report: Solved" or "Report: Not Solved" (lib/constants AUDIT_ACTIONS); the server is the only one that writes that action.
//  2. ONLY THE ADMIN OR SUPER-ADMIN RESOLVES, and only when this incident already holds a report that gives both the issue and the solution (written by anybody, since the last re-opening). An admin who solved it himself files that report in the same step (the Resolve form asks for it).
//     A report filed by Telecom or ETL hands the incident back to C&IT (status Processed); the two vendors' reports leave the status alone.
//  3. THE FIRST REPLY OF AN ADMIN on a New incident is no longer "Call accepted": it says who called and when (written by the screen), what was understood and what will be done.
// A plain comment that says nothing but "solved" is refused too (the person is sent to the report form).
// The screens: components/incident/action/FieldReportForm.tsx, components/incident/dialogs/ResolutionForm.tsx, components/incident/action/ActionPanel.tsx. The server applies the same rules: lib/incident-update-rules.ts.

import { DEPT_PAX_REGEX, EXECUTIVE_CUG_REGEX } from "dsp-shared/contactNo";
import { isBamsTypeName } from "./bams-type";
import { AUDIT_ACTIONS, INCIDENT_STATUS, INCIDENT_TYPES, RESOLUTION_ACTIONS, TEAMS, USER_ROLES } from "./constants";

export type ReportOutcome = "solved" | "not_solved";

export interface ReportInput {
  issueFound: string;
  outcome: ReportOutcome;
  /** The solution provided, or why a solution could not be provided. */
  details: string;
}

export const REPORT_MAX_CHARS = 2000;
/** Every part of a report needs at least this many words; the screen shows it in the rule box and in the word counters, so the number lives here once. */
export const REPORT_MIN_WORDS = 3;
const MIN_WORDS = REPORT_MIN_WORDS;
const MIN_CHARS = 12;

/** Words that carry no information on their own: a text made only of these is "solved" in other words. */
const FILLER = new Set(
  ("solved resolved fixed done ok okay completed complete working worked fine now is was are has have been be it the a an and as per this that problem issue job work call attended sorted cleared closed finished all good thanks thank you sir")
    .split(" ")
);

const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const substantive = (text: string): number => words(text).filter((w) => !FILLER.has(w)).length;

/** The text with its blank lines and edges tidied (a report is stored as labelled lines, so a field must not hold a line that looks like a label). */
export const tidy = (text: string): string => String(text ?? "").replace(/\r/g, "").replace(/\n{2,}/g, "\n").trim();

export const outcomeLabel = (o: ReportOutcome): string => (o === "solved" ? "Solution provided" : "Why a solution could not be provided");

export interface TextStatus { words: number; /** at least REPORT_MIN_WORDS words */ enough: boolean; /** enough, and not only filler words like "solved" or "done" */ ok: boolean }

/** How one box of the report stands, for its live word counter (same words the rules above count). */
export function reportTextStatus(text: string | null | undefined): TextStatus {
  const t = tidy(text ?? "");
  const n = words(t).length;
  return { words: n, enough: n >= MIN_WORDS && t.length >= MIN_CHARS, ok: n >= MIN_WORDS && t.length >= MIN_CHARS && substantive(t) >= 2 };
}

/** Why this report cannot be filed yet, or null when it is complete. */
export function reportProblem(input: Partial<ReportInput> | null | undefined): string | null {
  if (!input) return "Fill in the report.";
  const issue = tidy(input.issueFound ?? "");
  const details = tidy(input.details ?? "");
  if (input.outcome !== "solved" && input.outcome !== "not_solved") return "Choose whether a solution was provided or not.";
  if (issue.length > REPORT_MAX_CHARS || details.length > REPORT_MAX_CHARS) return `Each part can have at most ${REPORT_MAX_CHARS} characters.`;
  if (words(issue).length < MIN_WORDS || issue.length < MIN_CHARS || substantive(issue) < 2) return "Write what the issue was (at least 3 words). \"Solved\" alone is not a report.";
  if (words(details).length < MIN_WORDS || details.length < MIN_CHARS || substantive(details) < 2) {
    return input.outcome === "solved" ? "Write the solution you provided (at least 3 words)." : "Write why a solution could not be provided (at least 3 words).";
  }
  if (issue.toLowerCase() === details.toLowerCase()) return "The issue and the solution cannot be the same sentence.";
  return null;
}

export const reportAction = (o: ReportOutcome): string => (o === "solved" ? AUDIT_ACTIONS.REPORT_SOLVED : AUDIT_ACTIONS.REPORT_NOT_SOLVED);

/** The words stored in the audit entry: two labelled parts. */
export function reportComment(input: ReportInput): string {
  return `Issue found: ${tidy(input.issueFound)}\n\n${outcomeLabel(input.outcome)}: ${tidy(input.details)}`;
}

export interface ParsedReport { issueFound: string; outcome: ReportOutcome; details: string }

export const isReportAction = (action: string | null | undefined): boolean => action === AUDIT_ACTIONS.REPORT_SOLVED || action === AUDIT_ACTIONS.REPORT_NOT_SOLVED;

/** Reads a report back from an audit entry; null when the entry is no report or its words do not follow the format. */
export function parseReport(entry: { action: string; comment: string }): ParsedReport | null {
  if (!isReportAction(entry.action)) return null;
  const outcome: ReportOutcome = entry.action === AUDIT_ACTIONS.REPORT_SOLVED ? "solved" : "not_solved";
  const label = `\n\n${outcomeLabel(outcome)}: `;
  const text = String(entry.comment ?? "");
  const at = text.indexOf(label);
  if (!text.startsWith("Issue found: ") || at < 0) return null;
  return { issueFound: text.slice("Issue found: ".length, at), outcome, details: text.slice(at + label.length) };
}

// ---------------------------------------------------------------- who may file one, and what it does to the incident

export interface ReportTarget {
  status: string;
  assignedTeam?: string | null;
  incidentType?: { name?: string | null } | null;
}

const lower = (v: unknown) => String(v ?? "").toLowerCase();

/** May this role file a report on this incident right now? (The same limits as the view: a vendor only on its own type, Telecom and ETL only while the incident is with them, the admin once he has accepted it.) */
export function canFileReport(role: string | undefined, incident: ReportTarget | null | undefined): boolean {
  if (!incident) return false;
  const type = lower(incident.incidentType?.name);
  switch (role) {
    case USER_ROLES.ADMIN:
    case USER_ROLES.SYS_ADMIN:
      return incident.status === INCIDENT_STATUS.PROCESSED;
    case USER_ROLES.NETWORK_AMC:
      return incident.status === INCIDENT_STATUS.PROCESSED && type === lower(INCIDENT_TYPES.NETWORK);
    case USER_ROLES.BIOMETRIC_AMC:
      return incident.status === INCIDENT_STATUS.PROCESSED && isBamsTypeName(type);
    case USER_ROLES.TELECOM_USER:
      return incident.status === INCIDENT_STATUS.PENDING_TELECOM_ACTION && incident.assignedTeam === TEAMS.TELECOM;
    case USER_ROLES.ETL:
      return incident.status === INCIDENT_STATUS.PENDING_ETL;
    default:
      return false;
  }
}

/** The status a report leaves the incident in: Telecom and ETL hand it back to C&IT; for everybody else it does not change. */
export function statusAfterReport(role: string | undefined): string | undefined {
  return role === USER_ROLES.TELECOM_USER || role === USER_ROLES.ETL ? INCIDENT_STATUS.PROCESSED : undefined;
}

// ---------------------------------------------------------------- one report per round, one correction

interface RoundEntry { id?: string; action: string; author?: string | null }

/** The entries of the present round of work: after the last referral to a vendor, re-open or "Not resolved" (a new round gives the team a fresh report). */
function presentRound<T extends RoundEntry>(trail: readonly T[] | null | undefined): T[] {
  const all = trail ?? [];
  let from = 0;
  all.forEach((e, i) => { if (e.action === AUDIT_ACTIONS.REFERRED_TO_VENDOR || e.action === RESOLUTION_ACTIONS.RE_OPEN || e.action === RESOLUTION_ACTIONS.NOT_RESOLVED) from = i + 1; });
  return all.slice(from);
}

const sameAuthor = (a?: string | null, b?: string | null): boolean => Boolean(a && b) && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** The report this person has filed in the present round and not withdrawn, or null. Once it exists the form is locked (my rule, 2026-12-18). */
export function filedReportOf<T extends RoundEntry>(trail: readonly T[] | null | undefined, author: string | null | undefined): T | null {
  const mine = presentRound(trail).filter((e) => sameAuthor(e.author, author));
  return [...mine].reverse().find((e) => isReportAction(e.action)) ?? null;
}

/**
 * May this person correct the report they filed? Once only per round, only the Network or Biometric team, only while the incident is still Processed (the admin has not resolved it), and only their own report.
 * The correction deletes the old report's words at once and opens the form again.
 */
export function canCorrectReport(role: string | undefined, status: string, trail: readonly RoundEntry[] | null | undefined, author: string | null | undefined): boolean {
  if (role !== USER_ROLES.NETWORK_AMC && role !== USER_ROLES.BIOMETRIC_AMC) return false;
  if (status !== INCIDENT_STATUS.PROCESSED) return false;
  if (!filedReportOf(trail, author)) return false;
  return !presentRound(trail).some((e) => e.action === AUDIT_ACTIONS.REPORT_WITHDRAWN && sameAuthor(e.author, author));
}

/** The trail as the screen lists it: the empty line of a taken-back report is not shown. */
export function visibleTrail<T extends { action: string }>(trail: readonly T[] | null | undefined): T[] {
  return (trail ?? []).filter((e) => e.action !== AUDIT_ACTIONS.REPORT_WITHDRAWN);
}

// ---------------------------------------------------------------- may the admin resolve?

export interface TrailEntryLike { id?: string; action: string; comment: string; author?: string; timestamp?: string | Date }

const time = (t: string | Date | undefined): number => (t ? new Date(t).getTime() : 0);

/** The reports (and the password resets, which are complete by themselves) that count for the CURRENT round of work: those after the last re-opening. */
function entriesSinceReopen<T extends TrailEntryLike>(trail: readonly T[]): T[] {
  const ordered = [...trail].sort((a, b) => time(a.timestamp) - time(b.timestamp));
  let from = 0;
  ordered.forEach((e, i) => { if (e.action === RESOLUTION_ACTIONS.RE_OPEN) from = i + 1; });
  return ordered.slice(from);
}

/** A password reset states its own issue and solution (the account was locked or forgotten; the password was reset). */
const isReset = (e: TrailEntryLike) => e.action === AUDIT_ACTIONS.PASSWORD_RESET || e.action === AUDIT_ACTIONS.SAP_PASSWORD_RESET;

/** The latest complete "solved" report of this round of work, or null. Both parts (issue and solution) must be real: a report whose words were cut down to nothing does not count. */
export function solvedReportOf<T extends TrailEntryLike>(trail: readonly T[] | null | undefined): { entry: T; report: ParsedReport | null } | null {
  const round = entriesSinceReopen(trail ?? []);
  for (let i = round.length - 1; i >= 0; i--) {
    const e = round[i];
    if (isReset(e)) return { entry: e, report: null };
    const parsed = parseReport(e);
    if (parsed && parsed.outcome === "solved" && reportProblem(parsed) === null) return { entry: e, report: parsed };
  }
  return null;
}

/** Why the admin cannot resolve yet (what is missing), or null when he can. `own` is a report sent along with the Resolve step itself. */
export function resolveProblem(trail: readonly TrailEntryLike[] | null | undefined, own: Partial<ReportInput> | null | undefined): string | null {
  if (solvedReportOf(trail)) return null;
  if (own) {
    if (own.outcome !== "solved") return "To resolve, the report must say that a solution was provided.";
    return reportProblem(own);
  }
  return "To resolve, the incident needs a report that gives the issue found and the solution provided.";
}

// ---------------------------------------------------------------- a plain comment that only says "solved"

const SOLVED_WORDS = /\b(solved|resolved|fixed|done|completed|sorted|working fine)\b/i;

/** True for a comment that claims a solution without giving anything (e.g. "Solved", "Problem solved now", "Cable cut. Solved."). */
export function isBareSolvedComment(text: string | null | undefined): boolean {
  const t = String(text ?? "");
  return SOLVED_WORDS.test(t) && substantive(t) < MIN_WORDS;
}

export const BARE_SOLVED_MESSAGE = "Do not write only \"solved\". Use the report form: the issue found and the solution provided.";

// ---------------------------------------------------------------- the first reply of an admin

export const ISSUE_LABEL = "Issue understood:";
export const ACTION_LABEL = "Action planned:";
export const ACTION_CHOICES = ["Remote support", "Site visit", "Vendor visit", "Refer to Telecom / ETL"] as const;

/** `pax` is the incident's contact number: a department PAX, or an executive's CUG mobile number. `areaPax` is the optional, confirmed-working PAX of the area that an executive may add. */
export interface CallDetails { name?: string | null; pax?: string | null; areaPax?: string | null; at: string }

/** What to call the number the caller gave. An executive's CUG is a mobile number, never a PAX, so it must not be written as one. */
export function contactLabel(no: string): string {
  if (EXECUTIVE_CUG_REGEX.test(no)) return "CUG";
  return DEPT_PAX_REGEX.test(no) ? "PAX" : "Contact no.";
}

/** The first line of the first reply, prepared for the admin: who called and when. It is facts, so the screen shows it as it is; the rest of the reply is built from the answers of the form (composeFirstReply). */
export function callLine(call: CallDetails): string {
  const numbers = [call.pax, call.areaPax].map((n) => String(n ?? "").trim()).filter(Boolean).map((n) => `${contactLabel(n)} ${n}`);
  const who = [call.name ? `Call received from ${String(call.name).trim()}` : "Call received", ...numbers].join(", ");
  return `${who}, at ${call.at}.`;
}

export const CLARIFIED_LABEL = "Clarified by:";
/** What a first reply says when the admin judged the problem CLEAR (owner, 2026-12-17: the admin alone is the judge, for every incident type): nothing more is written, the caller's own words are the issue. */
export const CLEAR_WORDS = "Clear, as the caller described it.";
/** The ways to clear a doubt about a problem that was not clear at first. */
export const CLARIFY_CHOICES = [
  { value: "caller", text: "Phone call with the caller" },
  { value: "sp_admin", text: "Talk with a sup-admin" },
] as const;
export type Clarified = (typeof CLARIFY_CHOICES)[number]["value"];

export interface FirstReplyAnswers { line: string; understood: "yes" | "no" | null; clarified: Clarified | null; issue: string; action: string }

/** The first reply as one comment, in the labelled form the audit trail and the server's check know. The admin judges the problem CLEAR ("yes"): the call line and "Issue understood: Clear, as the caller described it." (CLEAR_WORDS), nothing else is asked. DOUBTFUL ("no"): the call line, "Issue understood:" (after the doubt was cleared), "Clarified by:" and "Action planned:". Until the question is answered (and, for "no", the way chosen) only the call line is returned, so the reply is not complete. */
export function composeFirstReply(a: FirstReplyAnswers): string {
  const way = CLARIFY_CHOICES.find((c) => c.value === a.clarified)?.text;
  if (a.understood === "yes") return `${a.line}\n${ISSUE_LABEL} ${CLEAR_WORDS}`;
  if (a.understood === null || !way) return a.line;
  return [a.line, `${ISSUE_LABEL} ${a.issue.trim()}`, `${CLARIFIED_LABEL} ${way}`, `${ACTION_LABEL} ${a.action.trim()}`].join("\n");
}

function labelled(text: string, label: string): string {
  const at = text.indexOf(label);
  if (at < 0) return "";
  const rest = text.slice(at + label.length);
  const next = rest.search(/\n(Issue understood:|Clarified by:|Action planned:)/);
  return (next < 0 ? rest : rest.slice(0, next)).trim();
}

/** Why a first reply cannot be sent, or null. A CLEAR reply (CLEAR_WORDS alone) is complete; one made after a doubt must say what was understood and what will be done. */
export function firstReplyProblem(comment: string | null | undefined): string | null {
  const text = String(comment ?? "");
  const issue = labelled(text, ISSUE_LABEL);
  const action = labelled(text, ACTION_LABEL);
  if (issue === CLEAR_WORDS && !action && !text.includes(`\n${CLARIFIED_LABEL}`)) return null;
  if (words(issue).length < 2 || issue.length < 6) return "Write what the issue is, in your own words (what the caller needs).";
  if (words(action).length < 2 || action.length < 6) return "Write the action planned (what will be done next).";
  return null;
}
