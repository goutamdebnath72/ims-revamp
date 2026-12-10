// lib/connectivity-power.ts
//
// THE TWO "POWER" CHECKS OF EVERY NETWORK TROUBLESHOOTING, written once (the owner, 2026-12-10: a lost network is very often a power matter, not a network one). Pure: no screen, no database.
//   * the MODEM: some PCs get their connection through a modem, and a modem that has run for long can hang; switching it off for 30 seconds and on again (then about 2 minutes) puts the PC right.
//   * the NETWORK SWITCH's POWER: the connection reaches an area through a switch, and the switch needs power too. When its place has load shedding (a power cut) the whole area loses the network, and the person rings the MRS department
//     (its PAX numbers come from the PAX directory, lib/mrs-pax.ts) to have the power put right; the network returns by itself when the power does.
// Used by the CCTV self-check (lib/cctv-triage.ts) and by the Network / Internet self-check (components/raise/connectivity/NetworkTroubleshooter.tsx), so both say the same things in the same words. The question cards are components/raise/connectivity/PowerQuestions.tsx.

/** Load shedding (a power cut) at a place: "cut" = yes; "on" = no, the power is on there; "unknown" = the person could not find out. */
export type PowerAnswer = "" | "cut" | "on" | "unknown";
/** The PC's connection and its modem: "none" = no modem; "fixed" = a modem, restarted, and everything opens now; "not_fixed" = a modem, restarted, and the network is still down. */
export type ModemAnswer = "" | "none" | "fixed" | "not_fixed";

/** What the person does with a modem, in one sentence (shown with the question). */
export const MODEM_RESTART_STEPS = "Switch it off, wait 30 seconds, switch it on, wait about 2 minutes";

/** "PAX 42222 / 41694", or where to find the number when none could be read. */
export function paxText(mrsPax: readonly string[] | undefined): string {
  const numbers = (mrsPax ?? []).filter(Boolean);
  return numbers.length ? `PAX ${numbers.join(" / ")}` : "their PAX number (it is in the PAX directory)";
}

/** The log line for the modem answer (without its step number). `kind`: "services" when the person looked at the four PC items (everything opens / something does not), "network" when the whole network is down (the network is back / still down). */
export function modemLine(a: Exclude<ModemAnswer, "">, kind: "services" | "network"): string {
  if (a === "none") return "Modem: The PC's connection does not go through a modem.";
  const head = "Modem: The PC's connection goes through a modem; it was restarted and";
  if (a === "fixed") return `${head} ${kind === "services" ? "everything opens now" : "the network is back"}.`;
  return `${head} ${kind === "services" ? "something still does not open" : "the network is still down"}.`;
}

/** The log line for the answer about the power at the network switch's place (without its step number). `whose` = "this PC's area" / "the DVR's area". */
export function switchPowerLine(whose: string, a: Exclude<PowerAnswer, "">): string {
  const head = `Power At The Network Switch's Place (${whose}): `;
  if (a === "cut") return `${head}LOAD SHEDDING / power cut there.`;
  if (a === "on") return `${head}No load shedding / power cut there.`;
  return `${head}The person could not find out whether there is load shedding (worth asking MRS).`;
}

/** The advice when the switch's place has no power. */
export function switchPowerCutAdvice(whose: string, mrsPax: readonly string[] | undefined): string {
  return `The network switch that serves ${whose} has no power, so the connection is lost there. Please contact the MRS department on ${paxText(mrsPax)} and ask them to restore the power. The network returns by itself when the power is back; look at it again then. If it does not return, raise this incident and the C&IT network team will visit.`;
}

/** The result line (the last of the log) when the switch's place has no power. */
export function switchPowerCutResult(whose: string, mrsPax: readonly string[] | undefined): string {
  return `RESULT: No power at the network switch of ${whose}, so the network is down there. User advised to contact MRS (${paxText(mrsPax)}) to restore the power. If the network does not return after the power is back, C&IT network team to visit.`;
}
