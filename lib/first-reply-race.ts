// lib/first-reply-race.ts
//
// TWO PEOPLE ANSWER THE SAME NEW INCIDENT AT ONCE: whose first reply stands. The admins and the SP Admins all see a New incident, and each may be writing the first reply (lib/field-report.ts). Without a rule both replies were saved.
// The owner's rule (2026-12-14): the MORE SENIOR person's first reply stands and the junior's is removed completely. Seniority is the rank of the live designation (dsp-shared/designation designationRank), and with the same rank the reply that arrived first stands.
// How it plays out, one incident at a time (the server takes a lock on the incident, so these happen one after the other, never together):
//   - the first reply to arrive is saved and the incident becomes Processed;
//   - a reply that arrives within FIRST_REPLY_WINDOW_MS and comes from a MORE senior person replaces it (the junior's entry is deleted, the senior's is written);
//   - a reply from an equal or more junior person is refused, with the name of who replied first; the screen keeps the text so it can be added as an ordinary comment;
//   - a reply that arrives later than the window is just an ordinary comment.
// Only a reply that the screen marked as a first reply (the admin was filling the first-reply form) is judged here. Pure: no database; the repository (lib/incident-repo-typeorm.ts) supplies the trail, the designations and the time. Tested by lib/first-reply-race.test.ts.
import { designationRank } from "dsp-shared/designation";
import { AUDIT_ACTIONS } from "./constants";
import { ISSUE_LABEL } from "./field-report";

/** A first reply of someone else, this recent, still decides who stands. */
export const FIRST_REPLY_WINDOW_MS = 10 * 60_000;

export interface TrailEntryFacts { id: string; author: string; action: string; comment: string; timestamp: Date | string }

/** A first reply is the "Action Taken" whose text starts with the call line and holds the "Issue understood:" line (lib/field-report.ts composeFirstReply). */
export function isFirstReplyEntry(e: Pick<TrailEntryFacts, "action" | "comment">): boolean {
  return e.action === AUDIT_ACTIONS.ACTION_TAKEN && /^Call received\b/.test(e.comment) && e.comment.includes(`\n${ISSUE_LABEL}`);
}

/** The first reply of the incident: the earliest one in the trail, or undefined. */
export function firstReplyOf(trail: readonly TrailEntryFacts[]): TrailEntryFacts | undefined {
  return trail.filter(isFirstReplyEntry).sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp))[0];
}

export type FirstReplyVerdict =
  | { kind: "ordinary" }
  | { kind: "replace"; entryId: string }
  | { kind: "refuse"; message: string };

/** What to do with a reply that the screen marked as a first reply. `sender` and `holder` are the person sending it and the person whose first reply is already there; the designations are today's. */
export function firstReplyVerdict(a: {
  marked: boolean;
  trail: readonly TrailEntryFacts[];
  sender: { name: string; designation: string | null | undefined };
  holder: { designation: string | null | undefined };
  now: Date;
}): FirstReplyVerdict {
  if (!a.marked) return { kind: "ordinary" };
  const held = firstReplyOf(a.trail);
  if (!held) return { kind: "ordinary" };
  if (held.author.trim().toLowerCase() === a.sender.name.trim().toLowerCase()) return { kind: "ordinary" };
  if (+a.now - +new Date(held.timestamp) > FIRST_REPLY_WINDOW_MS) return { kind: "ordinary" };
  if (designationRank(a.sender.designation) > designationRank(a.holder.designation)) return { kind: "replace", entryId: held.id };
  return { kind: "refuse", message: `${held.author} has already sent the first reply for this incident, so yours was not saved. Your text is kept: read the trail, and add it as a comment if it is still needed.` };
}

/** Thrown by the repository when a first reply is refused; the route answers 409 with the message. */
export class FirstReplyRefused extends Error {}
