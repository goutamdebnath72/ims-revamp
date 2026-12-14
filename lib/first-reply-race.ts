// lib/first-reply-race.ts
//
// TWO PEOPLE ANSWER THE SAME NEW INCIDENT AT ONCE: whose first reply stands. The admins and the SP Admins all see a New incident, and each may be writing the first reply (lib/field-report.ts). Without a rule both replies were saved.
// The owner's rule (2026-12-14): the MORE SENIOR person's first reply stands and the junior's is removed completely. Seniority is the rank of the live designation (dsp-shared/designation designationRank), and with the same rank the reply that arrived first stands.
// How it plays out, one incident at a time (the server takes a lock on the incident, so these happen one after the other, never together):
//   - the first reply to arrive is saved and the incident becomes Processed;
//   - a reply that arrives within FIRST_REPLY_WINDOW_MS and comes from a MORE senior person replaces it (the junior's entry is deleted, the senior's is written);
//   - a reply from an equal or more junior person is refused, with the name of who replied first (setAsideNotice); the screen puts the text back so it can be changed and added as an ordinary comment;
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
  return { kind: "refuse", message: setAsideNotice({ name: held.author, designation: a.holder.designation }, { designation: a.sender.designation }) };
}

/** What the person whose first reply was not kept is told (the screen shows it where they type, and puts their text back in the box to change and send as a comment). `holderDesignation` is the designation of the one whose reply stands. */
export function setAsideNotice(holder: { name: string; designation: string | null | undefined }, mine: { designation: string | null | undefined }): string {
  const who = designationRank(holder.designation) > designationRank(mine.designation) ? `${holder.name}, who is senior to you, has` : `${holder.name} has`;
  return `${who} already replied to this incident, so your first reply was not kept. Your text is back in the box below: change it if you wish and add it as a comment.`;
}

/** The first reply of someone else that stands in the trail, when this person's own sent first reply (`sentText`) is no longer there: it was replaced or turned away. Entries the screen has only guessed ("optimistic-") do not count. */
export function setAsideBy(trail: readonly (TrailEntryFacts & { authorDesignation?: string | null })[], me: string, sentText: string | null): { name: string; designation: string | null | undefined } | null {
  if (!sentText) return null;
  const real = trail.filter((e) => !String(e.id).startsWith("optimistic-"));
  const key = (n: string) => n.trim().toLowerCase();
  if (real.some((e) => key(e.author) === key(me) && e.comment === sentText)) return null;
  const held = firstReplyOf(real);
  if (!held || key(held.author) === key(me)) return null;
  return { name: held.author, designation: (held as { authorDesignation?: string | null }).authorDesignation };
}

/** Thrown by the repository when a first reply is refused; the route answers 409 with the message. */
export class FirstReplyRefused extends Error {}
