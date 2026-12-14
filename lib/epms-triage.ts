// lib/epms-triage.ts
//
// THE LOGIC OF THE "EPMS PASSWORD" INCIDENT TYPE, pure (no screen, no database). The screen is components/raise/need/NeedCheck.tsx; the shape is lib/need-check.ts.
// Why it exists (the owner, 2026-12-13): nearly every request under this type is "reset my EPMS password". C&IT does NOT reset it at all. An executive of HR does that job, so raising an incident is useless: the person is told who to contact and may leave the form. Anyone whose problem is something else goes on and raises the incident as usual.
// THE EXECUTIVE WHO DOES THE RESET CHANGES FROM TIME TO TIME, and his DESIGNATION changes too, so only his TICKET NUMBER is written here (EPMS_PASSWORD_HANDLER_TICKET). His name, his current designation and his department are read from the shared people table every time the advice is shown (/api/people/<ticket>, hooks/usePersonLive.ts); how the designation is written is dsp-shared/designation (src/designation.ts).
// His CUG mobile number is written next to the ticket number (EPMS_PASSWORD_HANDLER_MOBILE): it belongs to the person, so when the job passes to somebody else, change BOTH constants and nothing else (then commit and push so the live site gets it).

import { nameWithDesignation } from "dsp-shared/designation";
import { needTriage, type NeedAnswer, type NeedTriage } from "./need-check";

/** The ticket number of the executive who resets EPMS passwords now (Dashrath Rawani, HR; given by the owner on 2026-12-13). Change it here, and only here, when the job passes to another executive. */
export const EPMS_PASSWORD_HANDLER_TICKET = "490288";
/** His CUG mobile number (given by the owner on 2026-12-13). It goes with the ticket number above: change both together. */
export const EPMS_PASSWORD_HANDLER_MOBILE = "9434798997";

export type EpmsNeed = NeedAnswer;
export type EpmsTriage = NeedTriage;

/** The executive as the database has him today. */
export interface EpmsHandler {
  name: string;
  designation: string | null;
  department: string | null;
}

/** The EPMS Password type: any type whose name has "epms" in it. */
export function isEpmsIncidentType(typeName?: string | null): boolean {
  return String(typeName ?? "").toLowerCase().includes("epms");
}

/** "DASHRATH RAWANI, AGM (HR)": how the executive is written for the people. Until the database has answered (or if it cannot), nobody is named and nothing is guessed. */
export function epmsHandlerLine(h: EpmsHandler | null): string {
  if (!h?.name) return "the executive who does this work";
  const who = nameWithDesignation(h.name, h.designation);
  return h.department ? `${who} (${h.department})` : who;
}

/** What the person is told, in short and simple English. */
export const EPMS_ADVICE_TITLE = "You do not need to raise an incident";
export const EPMS_ADVICE_LEAD = "C&IT does not reset the EPMS password. Please do this:";
export function epmsAdviceSteps(h: EpmsHandler | null): readonly string[] {
  void h; // the name and the number are shown in the big contact card (epmsContact), so the steps do not repeat them
  return ["Call the executive who does this work. The name and the CUG mobile number are shown below.", "Ask for your EPMS password to be reset."];
}

/** What the big contact card shows: the executive as the database has him today and the CUG mobile number. Until the database has answered nobody is named and nothing is guessed, but the number is always there. */
export function epmsContact(h: EpmsHandler | null): { name: string; designation: string | null; department: string | null; mobile: string } {
  return { name: h?.name || "The executive who does this work", designation: h?.name ? h.designation : null, department: h?.name ? h.department : null, mobile: EPMS_PASSWORD_HANDLER_MOBILE };
}

const HEAD = "=== EPMS Password Check (Sequential Log) ===";

export function epmsTriage(need: EpmsNeed): EpmsTriage {
  return needTriage(need, {
    head: HEAD,
    reason: "1. Reason: The person does NOT want the EPMS password reset; something else is wrong with EPMS.",
    result: "RESULT: Not a password reset request. The person raised the incident for the other problem written above.",
  });
}
