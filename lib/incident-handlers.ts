// lib/incident-handlers.ts
//
// THE TWO NAMES THE RESULTS TABLE SHOWS AT ITS RIGHT END, worked out from an incident's audit trail (the thread of what was done, each entry with the name of whoever wrote it):
//   - "Call received by": the first admin or super-admin who wrote anything on the incident, the person who took the call (the first thing an admin writes is the first answer to the caller).
//   - "Last comment by": whoever from the support side wrote last: an admin, a super-admin, Telecom, ETL or any vendor. The employee's own entries (confirming or closing it) are not counted, the column answers "who on the support side touched it last".
// An entry carries only the author's NAME, so the role of an author is looked up by name among the people who are not ordinary employees (the caller gives that map, lower-cased). A name that is no longer on that list is skipped, never guessed.
// Pure, so tests can pin it; the database side is in lib/incident-repo-typeorm.ts. Read by the incident list answer; tested by lib/incident-handlers.test.ts.

import { USER_ROLES } from "./constants";

export interface TrailEntry {
  author: string;
  timestamp: Date | string;
}

export interface Handlers {
  receivedBy: string | null;
  lastCommentBy: string | null;
}

/** The roles that take calls. */
const CALL_TAKERS: readonly string[] = [USER_ROLES.ADMIN, USER_ROLES.SYS_ADMIN];

/** How an author's name is compared: no case, no stray spaces. */
export const nameKey = (name: string | null | undefined): string => String(name ?? "").trim().toLowerCase();

const time = (t: Date | string): number => new Date(t).getTime();

/** `staffByName`: lower-cased name → role, for everybody who is not an ordinary employee. */
export function pickHandlers(trail: readonly TrailEntry[], staffByName: ReadonlyMap<string, string>): Handlers {
  const ordered = [...trail].sort((a, b) => time(a.timestamp) - time(b.timestamp));
  let receivedBy: string | null = null;
  let lastCommentBy: string | null = null;
  for (const entry of ordered) {
    const role = staffByName.get(nameKey(entry.author));
    if (!role) continue;
    if (receivedBy === null && CALL_TAKERS.includes(role)) receivedBy = entry.author.trim();
    lastCommentBy = entry.author.trim();
  }
  return { receivedBy, lastCommentBy };
}
