// lib/requestor-answer.ts
//
// THE THREE ANSWERS OF THE PERSON WHO RAISED AN INCIDENT once the support team has taken it up (the owner, 2026-12-17). Pure: the words of the three dialogs, the checks the screen and the server both use, and the body that is sent.
//   Resolved      "the support team's work solved my problem and I got the benefit": the words of what happened and the stars; the incident becomes Resolved and needs nobody's further confirmation.
//   Not resolved  "it is not solved" (for example the new password does not work): the words say what is wrong; the incident stays open and the admin sees them at once, and can act again (a password reset can be done again).
//   Close         "I do not need any service on this incident any more, for any reason": a reason from the list and the words. It does NOT say the problem was solved, and the dialog says so, because people press Close when they mean Resolved.
// Used by components/incident/dialogs/RequestorAnswerDialog.tsx, lib/incident-update-rules.ts (the server), lib/incident-view-rules.ts. Tested by lib/requestor-answer.test.ts.
import { AUDIT_ACTIONS, INCIDENT_STATUS, RESOLUTION_ACTIONS } from "./constants";
import { USER_CLOSING_REASONS } from "./closing-rules";
import type { ResolutionInput } from "./incident-update";
import { solutionStands } from "./solution-wait";

export type AnswerMode = "resolved" | "not_resolved" | "close";

export interface AnswerInput { comment: string; rating?: number | null; closingReason?: string | null }

/** The actions a person who raised an incident may send (nothing else: the server refuses any other action word from them, so nobody can write an "audit" line of their own). */
export const REQUESTOR_ACTIONS: readonly string[] = [RESOLUTION_ACTIONS.RESOLVE, RESOLUTION_ACTIONS.CLOSE, RESOLUTION_ACTIONS.RE_OPEN, RESOLUTION_ACTIONS.ACCEPT_CLOSE, RESOLUTION_ACTIONS.USER_RESOLVE, RESOLUTION_ACTIONS.NOT_RESOLVED];

export interface AnswerWords { title: string; intro: string; /** shown only for Close: the difference from Resolved, in plain words */ difference?: string; commentLabel: string; placeholder: string; confirm: string }

export const ANSWER_WORDS: Record<AnswerMode, AnswerWords> = {
  resolved: {
    title: "My problem is solved",
    intro: "Press this only if the support team's work solved your problem and you got the benefit from it. Your words and stars go to the support team.",
    commentLabel: "What happened? (for example: I logged in with the new password)",
    placeholder: "Write in your own words that it is working now…",
    confirm: "Yes, it is resolved",
  },
  not_resolved: {
    title: "It is not solved yet",
    intro: "Tell the support team what is still wrong (for example: the new password does not work). The incident stays open, and they will see your words and act again.",
    commentLabel: "What is still wrong?",
    placeholder: "Write what you tried and what you see…",
    confirm: "Tell the support team",
  },
  close: {
    title: "Close this incident",
    intro: "Closing means you do not need any service on this incident any more, for any reason. You say the reason below.",
    difference: "Closing is NOT the same as resolved. If the support team solved your problem, do not close: cancel this window and press Resolved, so that they get your thanks and your stars.",
    commentLabel: "Why do you not need any service on this incident?",
    placeholder: "Write your reason in your own words…",
    confirm: "Close the incident",
  },
};

/** Words at the top of the Close dialog when the support team has already acted (a password reset, a report): the person is most likely pressing the wrong button. */
export const CLOSE_AFTER_SUPPORT = "The support team has already acted on this incident. If their work solved your problem, cancel and press Resolved instead.";

/** Has the support team already done something that could have solved it? (a password reset, or a report that says solved) */
export function supportHasActed(trail: readonly { action: string }[] | null | undefined): boolean {
  return (trail ?? []).some((e) => e.action === AUDIT_ACTIONS.PASSWORD_RESET || e.action === AUDIT_ACTIONS.SAP_PASSWORD_RESET || e.action === AUDIT_ACTIONS.REPORT_SOLVED);
}

const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;
const WORDS_NEEDED = 2;

/** Why the answer cannot be sent yet (the sentence to show), or null. The server uses the same rule. */
export function answerProblem(mode: AnswerMode, input: Partial<AnswerInput>): string | null {
  const comment = String(input.comment ?? "");
  if (wordCount(comment) < WORDS_NEEDED) return mode === "close" ? "Write your reason in a few words." : mode === "resolved" ? "Write in a few words what happened." : "Write in a few words what is still wrong.";
  if (mode === "resolved") {
    const r = input.rating;
    if (typeof r !== "number" || !Number.isInteger(r) || r < 1 || r > 5) return "Give 1 to 5 stars.";
  }
  if (mode === "close" && !(USER_CLOSING_REASONS as readonly string[]).includes(String(input.closingReason ?? ""))) return "Choose a reason for closing.";
  return null;
}

/** What is sent for an answer, in the shape the page's resolution step takes (lib/incident-update.ts resolutionPayload). */
export function answerInput(mode: AnswerMode, input: AnswerInput): ResolutionInput {
  const comment = input.comment.trim();
  if (mode === "resolved") return { action: RESOLUTION_ACTIONS.USER_RESOLVE, comment, rating: input.rating ?? null };
  if (mode === "not_resolved") return { action: RESOLUTION_ACTIONS.NOT_RESOLVED, comment };
  return { action: RESOLUTION_ACTIONS.CLOSE, comment, closingReason: input.closingReason ?? null };
}

/**
 * The server's check of what a person who raised the incident sends (the screen is not trusted): only the actions above, and each with what it needs. `status` is the incident's status now; `trail` is its audit trail: Resolved and Not resolved are answers to a SOLUTION (lib/solution-wait.ts), so they are refused before the admin has given one. Returns the message to answer with, or null.
 */
export function requestorAnswerProblem(status: string, body: Record<string, unknown>, trail?: readonly { action: string; comment: string }[] | null): string | null {
  const given = trail === undefined ? true : solutionStands(trail);
  const action = typeof body.action === "string" ? body.action.trim() : "";
  if (action && !REQUESTOR_ACTIONS.includes(action)) return "That action cannot be sent from here.";
  const comment = typeof body.comment === "string" ? body.comment : "";
  if (action === RESOLUTION_ACTIONS.USER_RESOLVE) {
    if (body.status !== INCIDENT_STATUS.RESOLVED) return "That action is only for saying the incident is resolved.";
    if (status !== INCIDENT_STATUS.PROCESSED) return "An incident can be marked resolved once the support team has taken it up and while it is open.";
    if (!given) return "The support team has not given the solution yet. You can say it is solved after they have.";
    return answerProblem("resolved", { comment, rating: typeof body.rating === "number" ? body.rating : Number(body.rating) });
  }
  if (action === RESOLUTION_ACTIONS.NOT_RESOLVED) {
    if (body.status !== undefined && body.status !== null) return "Saying it is not solved does not change the status.";
    if (status !== INCIDENT_STATUS.PROCESSED) return "You can say it is not solved while the support team is working on it.";
    if (!given) return "The support team has not given the solution yet. You can say it is not solved after they have.";
    return answerProblem("not_resolved", { comment });
  }
  if (body.status === INCIDENT_STATUS.RESOLVED) return "An incident is marked resolved with the Resolved button.";
  return null;
}

/** The newest entry of the trail is the person's own "not solved": the support team has not answered yet. */
export function lastAnswerIsNotResolved(trail: readonly { action: string }[] | null | undefined): boolean {
  const t = trail ?? [];
  return t.length > 0 && t[t.length - 1].action === RESOLUTION_ACTIONS.NOT_RESOLVED;
}

/** The newest entry is the person's own re-opening: a new round of work begins, and the admin sees the reason. */
export function lastAnswerIsReopen(trail: readonly { action: string }[] | null | undefined): boolean {
  const t = trail ?? [];
  return t.length > 0 && t[t.length - 1].action === RESOLUTION_ACTIONS.RE_OPEN;
}

/** The newest entry is the person's own re-opening or "not solved": the form waits for the support team's reply. */
export function waitingForSupport(trail: readonly { action: string }[] | null | undefined): boolean {
  const t = trail ?? [];
  const last = t.length > 0 ? t[t.length - 1].action : "";
  return last === RESOLUTION_ACTIONS.RE_OPEN || last === RESOLUTION_ACTIONS.NOT_RESOLVED;
}

/** A password reset counts only until the person says it did not work or re-opens the incident: after a later "not solved" or re-opening the admin may reset again (a new round of work). */
export function resetStands(trail: readonly { action: string; timestamp?: string | Date }[] | null | undefined): boolean {
  const t = trail ?? [];
  let lastReset = -1;
  t.forEach((e, i) => { if (e.action === AUDIT_ACTIONS.PASSWORD_RESET || e.action === AUDIT_ACTIONS.SAP_PASSWORD_RESET) lastReset = i; });
  if (lastReset < 0) return false;
  return !t.slice(lastReset + 1).some((e) => e.action === RESOLUTION_ACTIONS.NOT_RESOLVED || e.action === RESOLUTION_ACTIONS.RE_OPEN);
}
