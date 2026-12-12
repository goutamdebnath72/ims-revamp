// lib/pc-start.ts
//
// THE "DOES THE PC START PROPERLY?" CHECK, written once (the owner, 2026-12-11). Pure: no screen, no database.
// A person whose PC does not boot properly, or does not show the desktop, says "nothing is opening", so no network, and asks for the network vendor people to be sent. But a PC that has not started has either a HARDWARE fault or an OPERATING SYSTEM (Windows) fault, and both belong to ETL, an independent department like C&IT, not to the network team.
// So this is asked FIRST, before any network question, wherever the person is about to test things on a PC:
//   * the Network / Internet self-check (components/raise/connectivity/NetworkTroubleshooter.tsx): question 1, before the four items are tried;
//   * the CCTV self-check (lib/cctv-triage.ts): in the PC branch, before the four items are tried on the PC that shows the cameras.
// "ok" -> the questions go on as before.  "broken" -> the self-check stops there: the verdict is "not a network fault, ETL", the person is told it is beyond the scope of C&IT and to ring ETL (its PAX numbers are read from the PAX directory, lib/mrs-pax.ts), and the incident can still be raised (the log goes to the administrator).
// Nothing here moves the incident by itself. The administrator confirms (usually by a call) and refers it with the existing "Refer to ETL" button (lib/referral-tasks.ts: Hardware Issue / OS Related Issue). That button exists only for the type PC & PERIPHERALS, so the log tells the administrator to change the type first.
// The question card is components/raise/connectivity/PcStartQuestion.tsx.

import { INCIDENT_TYPES } from "./constants";
import { paxText } from "./connectivity-power";

/** "ok" = Windows starts and the desktop appears; "broken" = it does not start properly, or no desktop appears. */
export type PcStartAnswer = "" | "ok" | "broken";

/** Who looks at it first when the PC does not start. */
export const PC_START_TEAM = "ETL";

export const PC_NOT_STARTING_HEADLINE = "If the desktop of your PC is not appearing, it might be a hardware or OS related issue.";

/** The advice for the person raising, when the PC does not start: short. ETL's PAX numbers are shown beside it as chips (the sentence names where to find them only when none could be read). */
export function pcNotStartingAdvice(etlPax: readonly string[] | undefined): string {
  const numbers = (etlPax ?? []).filter(Boolean).length > 0;
  return `This is beyond the scope of C&IT. Please contact the ETL department${numbers ? "." : `: ${paxText(etlPax)}.`}`;
}

/** The log line for the answer (without its step number). `whose` = "that PC" / "the PC that shows the cameras". */
export function pcStartLine(whose: string, a: Exclude<PcStartAnswer, "">): string {
  const head = `PC Start (${whose}): `;
  if (a === "ok") return `${head}Windows starts properly and the desktop appears.`;
  return `${head}The PC does not start properly, or the desktop does not appear (Windows does not load, or stops on a black screen, a logo or an error message).`;
}

/** The result line (the last of the log) when the PC does not start. */
export function pcNotStartingResult(etlPax: readonly string[] | undefined): string {
  return `RESULT: NOT a network fault — nothing can open on a PC without its desktop. PC hardware or Windows (OS) fault suspected, beyond the scope of C&IT: user advised to contact ETL (${paxText(etlPax)}). Administrator to confirm, change the Incident Type to ${INCIDENT_TYPES.PC_PERIPHERALS} and refer to ETL (Hardware Issue / OS Related Issue).`;
}
