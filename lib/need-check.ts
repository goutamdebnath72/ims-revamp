// lib/need-check.ts
//
// THE SHARED SHAPE OF THE "WHAT DO YOU NEED?" CHECKS, pure. Two incident types ask the one same question first, because most people who raise them only want a PASSWORD changed, and that is not an incident:
//   SRM Portal   (lib/srm-triage.ts)  - they are told to send a mail from inside SAP;
//   EPMS Password (lib/epms-triage.ts) - they are told who resets it (C&IT does not).
//   "password"  - the person wants the password changed -> the advice is shown and they may leave the form; nothing is raised, so the form is NOT ready (no Step 2);
//   "other"     - anything else is wrong                -> the form is ready; the choice is written into the incident's description (like the other self-checks) and the person raises it as usual.

export type NeedAnswer = "" | "password" | "other";

export interface NeedTriage {
  /** Step 2 may open: the person said it is something other than a password change. */
  ready: boolean;
  /** The person only needs the password changed: the advice is shown and no incident is needed. */
  advice: boolean;
  summaryLines: string[];
}

/** `head` is the log's header line, `reason` and `result` its two lines (the description parser in lib/raise-journey.ts reads them). */
export function needTriage(need: NeedAnswer, log: { head: string; reason: string; result: string }): NeedTriage {
  if (need === "other") return { ready: true, advice: false, summaryLines: [log.head, log.reason, log.result] };
  return { ready: false, advice: need === "password", summaryLines: [] };
}
