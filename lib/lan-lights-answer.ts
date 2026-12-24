// lib/lan-lights-answer.ts
//
// WHAT THE PERSON AT THE PC ANSWERS ABOUT THE TWO SMALL LIGHTS OF THE LAN PORT (my request, 2026-12-24). "The lights are not glowing" is not one answer: there are FOUR things a person can see, and the admin's knowledge window (lib/lan-lights-knowledge.ts) already tells them apart.
// Before this the Raise page asked only "dead" or "glowing properly", so a PC with ONLY the steady light on (a good cable, no data) or ONLY the blinking light on (a link that keeps dropping) was recorded as "dead". Now the person picks the one that matches, and the page follows it:
//   both lights off        -> no link at all            -> the power at the switch's place is asked, then the Network Team       ("no-link")
//   only the blinking light -> the link keeps dropping   -> the same way as no link (the cable is the first suspect)              ("no-link")
//   only the steady light   -> the wire link is good, no data moves -> wait 10 minutes, restart again, then the Network Team     ("wait")
//   both lights glowing     -> the physical side is fine -> wait 10 minutes, restart again, then the Network Team                 ("wait")
// The pictures (which light is off, steady or blinking) and the colours are the admin knowledge's own (LAN_LIGHTS_CASES), so the two windows can never disagree. Pure; the screens are components/raise/connectivity/NetworkTroubleshooter.tsx and LanPortVisual.tsx.
import { LAN_LIGHTS_CASES, type LanLightsCase, type LanLightsTone, type LedState } from "./lan-lights-knowledge";

/** "" = not answered yet. "off" and "blinking_ok" are the two answers the page always had (saved drafts and old incidents keep them), the other two are new. */
export type LanLightsOutcome = "" | "off" | "steady_only" | "blink_only" | "blinking_ok";
export type LanLightsChoice = Exclude<LanLightsOutcome, "">;

export interface LanLightsAnswer {
  value: LanLightsChoice;
  /** The few words on the picture's own buttons. */
  short: string;
  /** The title of the answer box. */
  title: string;
  /** One plain sentence: what the person sees. */
  text: string;
  tone: LanLightsTone;
  /** The upper light (the activity light, the one that blinks) and the lower light (the link light, the one that stays steady). */
  top: LedState;
  bottom: LedState;
  /** The words on the small badge of the zoomed picture. */
  pill: string;
  /** The line of the self-check log that the admin reads (and that is saved with the incident). */
  log: string;
}

const CASE_OF: Record<LanLightsChoice, LanLightsCase["id"]> = { off: "both-off", steady_only: "link-only", blink_only: "blink-only", blinking_ok: "both-on" };
const caseOf = (value: LanLightsChoice): LanLightsCase => LAN_LIGHTS_CASES.find((c) => c.id === CASE_OF[value])!;

const WORDS: Record<LanLightsChoice, Pick<LanLightsAnswer, "short" | "title" | "text" | "pill" | "log">> = {
  off: {
    short: "Both lights off",
    title: "Both lights are off",
    text: "Neither light glows, even after reseating the cable. (A PC that is switched off also shows no light: make sure it is on.)",
    pill: "No Signal / Unplugged",
    log: "Rear LAN Port LEDs: BOTH lights OFF / not glowing (no link signal reaches the PC).",
  },
  steady_only: {
    short: "Only the steady light",
    title: "Only the steady light is on",
    text: "One light glows and never blinks. The other light is off. (Watch for 10 seconds: the blink can be very fast.)",
    pill: "Link only, no data",
    log: "Rear LAN Port LEDs: ONLY the steady (link) light glows and it never blinks; the blinking light is OFF (the wire link is good, but no data moves).",
  },
  blink_only: {
    short: "Only the blinking light",
    title: "Only the blinking light is on",
    text: "One light blinks. The steady light is off. This is rare.",
    pill: "Link keeps dropping",
    log: "Rear LAN Port LEDs: ONLY the blinking light glows; the steady (link) light is OFF (the link keeps dropping; the cable or connector is the first suspect).",
  },
  blinking_ok: {
    short: "Both glowing properly",
    title: "Both Lights Glowing Properly",
    text: "One light is fixed steady AND the other is blinking (usually Amber/Orange blinks, Green fixed)",
    pill: "Normal Physical Link",
    log: "Rear LAN Port LEDs: Confirmed one light fixed and the other blinking (usually Amber blinking, Green fixed) - glowing properly.",
  },
};

/** The four answers in the order they are shown: the faults first, the good one last. */
export const LAN_LIGHTS_ANSWERS: readonly LanLightsAnswer[] = (["off", "steady_only", "blink_only", "blinking_ok"] as const).map((value) => {
  const c = caseOf(value);
  return { value, ...WORDS[value], tone: c.tone, top: c.top, bottom: c.bottom };
});

export const lanLightsAnswer = (outcome: LanLightsOutcome): LanLightsAnswer | null => LAN_LIGHTS_ANSWERS.find((a) => a.value === outcome) ?? null;

/** No steady link light, so no link: the PC and the switch do not see each other (or only on and off). The power at the switch's place is asked next. */
export const lightsNoLink = (outcome: LanLightsOutcome): boolean => outcome === "off" || outcome === "blink_only";

/** The steady link light is on: the wire is good. The 10-minute wait and second restart follow. */
export const lightsLinkUp = (outcome: LanLightsOutcome): boolean => outcome === "steady_only" || outcome === "blinking_ok";

/** What the picture draws before any answer: the healthy pair, as the reference (as it always did). */
export const REFERENCE_LIGHTS = lanLightsAnswer("blinking_ok")!;

export const isLanLightsOutcome = (v: unknown): v is LanLightsOutcome => v === "" || LAN_LIGHTS_ANSWERS.some((a) => a.value === v);

/** The conclusion of the self-check when the wire link is good and the network is STILL down after the 10-minute wait and the second restart (the person has then done every step; lib/troubleshooting.ts counts a log with a conclusion as a finished self-check, so the admin need not repeat it by phone). */
export function lanLightsWaitResult(outcome: LanLightsOutcome): string {
  return outcome === "steady_only"
    ? "RESULT: The wire link is good (only the steady light glows) but no data moves, and the network is still down after the 10-minute wait and second restart — forward to Network Team (the PC's network card and the switch port setting to be checked)."
    : "RESULT: The physical link is healthy (both LAN lights fine) but the network did not return after the 10-minute wait and second restart — forward to Network Team.";
}
