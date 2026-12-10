// lib/cctv-triage.ts
//
// THE LOGIC OF THE "CCTV" INCIDENT TYPE, pure (no screen, no database): what the person answers on the Raise page and what the administrator is told. The screen is components/raise/cctv/CctvTroubleshooter.tsx.
//
// THE SETUP (as the owner confirmed it, 2026-12-10): each camera's cable goes to the back of the DVR. The DVR then gives the pictures out in TWO separate ways:
//   - a VIDEO cable (HDMI / VGA / AV) straight to a TV or monitor: the network is NOT involved in this view at all;
//   - a LAN cable (RJ45, at the back) to the network switch: a PC on the DSP network opens the DVR through viewer software or a browser, so the network IS involved in this view.
// Three things can be behind a lost view: no POWER (at the DVR, or at the network switch that serves the area), the NETWORK (the C&IT network team goes to the area), or the cameras' cables / the cameras / the DVR itself (Telecom's work; the administrator refers the incident to Telecom).
// Power is the commonest cause and also reaches the network: the switch that carries the area's connection has its own power, and a PC that gets its connection through a MODEM loses it when the modem hangs (a restart puts it right).
// The questions, in order (the screen numbers them 1, 2, 3 ...; the log numbers the steps it shows):
//   1. Are ALL the cameras not showing, or only SOME?  A network fault, or a dead DVR, takes every view away; one dead camera is its cable or the camera itself -> Telecom, nothing else to ask.
//   2. (All cameras) Is there LOAD SHEDDING (a power cut) at the place where the DVR is?  The DVR is usually far from the person who reports, so it is asked before anything else.
//        yes -> nothing else can work: the person rings the MRS department (its PAX numbers come from the PAX directory, lib/mrs-pax.ts) to have the power put right;  no, or "could not find out" -> the questions below.
//   3. (All cameras, power not cut) How are the views seen: on a PC (viewer software / browser, over the network) or on a TV / monitor plugged into the DVR?
//        TV / monitor -> the network cannot be the cause -> Telecom; the person is told the two things they can check themselves (the screen's input, the DVR's power light).
//   4. (PC) The same four checks as the Network self-check (lib/connectivity-services.ts): does www.dsp.com, SAP, iLink and Internet open on that PC?
//        everything installed opens -> the PC's network is fine, go to the viewer question (6).
//        something does not open -> the PC's network is the suspect: first the MODEM question (5), then the SWITCH POWER question (7).
//   5. (PC, something does not open) Is the PC's connection given through a MODEM?  If it is, restart it (off, 30 seconds, on, about 2 minutes) and look again.
//        no modem, or the modem was restarted and something still does not open -> the switch question (7);  the modem was restarted and everything opens now -> the PC's network is fine, go on to the viewer question (6).
//   6. (PC, the PC's network is fine) What does the viewer show?
//        it cannot connect to the DVR -> the DVR's own LAN cable / switch port / power is the suspect -> the switch question (7);
//        it connects but the pictures are black -> the network is fine -> the cameras' cables -> Telecom.
//   7. (a network fault is suspected) Is there load shedding at the place of the NETWORK SWITCH that serves the area?
//        yes -> the switch has no power: the person rings MRS; the network returns by itself when the power does;  no, or "could not find out" -> the C&IT network team.
// The result is a verdict line and a short log, added to the incident's description (like the other self-checks), so the administrator sees at once where to send it. Nothing here moves the incident by itself: the administrator refers it to Telecom with the usual button.

import { INITIAL_SERVICE_STATUS, SERVICES, serviceLabel, tallyServices, type ServiceStatuses } from "./connectivity-services";

export type CctvScope = "" | "all" | "some";
/** How the camera views are seen: "pc" = viewer software / browser over the network; "screen" = a TV or monitor plugged into the DVR. */
export type CctvLink = "" | "pc" | "screen";
/** What the viewer on the PC shows when the PC's own network is fine. */
export type CctvViewer = "" | "no_connect" | "no_picture";
/** Load shedding (a power cut) at a place: "cut" = yes; "on" = no, the power is on there; "unknown" = the person could not find out. Used for the DVR's place and for the network switch's place. */
export type CctvPower = "" | "cut" | "on" | "unknown";
/** The PC's connection and its modem: "none" = no modem; "fixed" = a modem, restarted, and everything opens now; "not_fixed" = a modem, restarted, and something still does not open. */
export type CctvModem = "" | "none" | "fixed" | "not_fixed";

export interface CctvAnswers {
  scope: CctvScope;
  link: CctvLink;
  services: ServiceStatuses;
  viewer: CctvViewer;
  /** Power at the DVR's place. */
  power: CctvPower;
  modem: CctvModem;
  /** Power at the network switch's place. */
  switchPower: CctvPower;
}

export const INITIAL_CCTV_ANSWERS: CctvAnswers = { scope: "", link: "", services: INITIAL_SERVICE_STATUS, viewer: "", power: "", modem: "", switchPower: "" };

/** What the verdict may need from outside the answers: the MRS department's PAX numbers (lib/mrs-pax.ts), when they could be read. */
export interface CctvContext {
  mrsPax?: readonly string[];
}

/** Why the view is lost, as far as the answers can tell. "" = not enough answers yet. */
export type CctvVerdict =
  | ""
  | "camera_or_cable" // only some cameras are lost
  | "power_cut" // all cameras lost and the place of the DVR has load shedding
  | "switch_power_cut" // the network is lost and the place of the network switch has load shedding
  | "direct_screen" // all cameras lost on a TV / monitor plugged into the DVR: not the network
  | "network" // all cameras lost on a PC and something on the PC does not open
  | "dvr_unreachable" // the PC's network is fine but its viewer cannot connect to the DVR
  | "not_network"; // the PC's network is fine and the viewer connects, but the pictures are black

export type CctvTeam = "C&IT network team" | "Telecom" | "MRS department";

export interface CctvTriage {
  /** The self-check is complete: the form may go on. */
  ready: boolean;
  verdict: CctvVerdict;
  /** Short sentence for the verdict card, in plain words for the person raising. */
  headline: string;
  /** What the person is advised to do now. */
  advice: string;
  /** Who looks at it first. Empty until there is a verdict. */
  team: CctvTeam | "";
  /** The lines added to the description for the administrator (empty until ready). */
  summaryLines: string[];
}

const NOTHING: CctvTriage = { ready: false, verdict: "", headline: "", advice: "", team: "", summaryLines: [] };

const HEAD = "=== CCTV Self-Check (Sequential Log) ===";

/** The log: the header, the steps that were answered, numbered in the order they are shown, and the result. */
function logOf(steps: readonly string[], result: string): string[] {
  return [HEAD, ...steps.map((s, i) => `${i + 1}. ${s}`), result];
}

const SCOPE_ALL = "Cameras Affected: ALL the cameras of this DVR show no view.";
const SCOPE_SOME = "Cameras Affected: Only SOME of the cameras show no view (the others of this DVR are fine).";
const DVR_POWER_ON = "Power At The DVR's Place: No load shedding / power cut there.";
const DVR_POWER_UNKNOWN = "Power At The DVR's Place: The person could not find out whether there is load shedding (worth asking the people there, or MRS).";
const DVR_POWER_CUT = "Power At The DVR's Place: LOAD SHEDDING / power cut there.";

/** The verdict alone, for the places that only need the word. */
export function cctvVerdict(a: CctvAnswers): CctvVerdict {
  return cctvTriage(a).verdict;
}

/** "PAX 42222 / 41694", or where to find the number when none could be read. */
function paxText(mrsPax: readonly string[] | undefined): string {
  const numbers = (mrsPax ?? []).filter(Boolean);
  return numbers.length ? `PAX ${numbers.join(" / ")}` : "their PAX number (it is in the PAX directory)";
}

export function cctvTriage(a: CctvAnswers, ctx: CctvContext = {}): CctvTriage {
  if (a.scope === "some") {
    return {
      ready: true,
      verdict: "camera_or_cable",
      team: "Telecom",
      headline: "Only some cameras are lost, so this is not a network fault.",
      advice: "A network fault takes every view away. When only some cameras are lost, the cable of that camera, or the camera itself, is the suspect. Please say in the description which cameras are not showing; the administrator will refer this to Telecom, and you may also contact Telecom directly.",
      summaryLines: logOf([SCOPE_SOME], "RESULT: NOT a network fault (a network fault would take every view). Camera cable / camera suspected — refer to Telecom (Camera issue)."),
    };
  }
  if (a.scope !== "all") return NOTHING;

  // 2. power at the DVR's place
  if (a.power === "cut") {
    const pax = paxText(ctx.mrsPax);
    return {
      ready: true,
      verdict: "power_cut",
      team: "MRS department",
      headline: "With load shedding at the DVR's place, the DVR and the cameras cannot work.",
      advice: `Please contact the MRS department on ${pax} and ask them to restore the power at the DVR's place. When the power is back the DVR needs a few minutes to start; look at the views again then. If they do not return, raise this incident.`,
      summaryLines: logOf([SCOPE_ALL, DVR_POWER_CUT], `RESULT: No power at the DVR's place, so no camera view is possible. User advised to contact MRS (${pax}) to restore the power. Not a network or Telecom fault until the power is back.`),
    };
  }
  if (a.power !== "on" && a.power !== "unknown") return NOTHING;
  const base = [SCOPE_ALL, a.power === "on" ? DVR_POWER_ON : DVR_POWER_UNKNOWN];

  // 3. a TV or monitor on the DVR: no network
  if (a.link === "screen") {
    return {
      ready: true,
      verdict: "direct_screen",
      team: "Telecom",
      headline: "A TV or monitor plugged into the DVR does not use the network, so this is not a network fault.",
      advice: "Please check two things: the TV / monitor is switched on and set to the right input (HDMI, VGA or AV), and the DVR's power light is on. If both are fine, the DVR, the cameras or their cables are the suspect, which is Telecom's work: the administrator will refer this incident to Telecom, and you may also contact Telecom directly.",
      summaryLines: logOf([...base, "Views Seen On: a TV / monitor plugged straight into the DVR (HDMI / VGA / AV) — the network is not involved in this view."], "RESULT: NOT a network fault. DVR / cameras / their cables suspected — refer to Telecom (Camera issue)."),
    };
  }
  if (a.link !== "pc") return NOTHING;
  base.push("Views Seen On: a PC (viewer software / browser over the network).");

  // 4. the PC's four checks
  const t = tallyServices(a.services);
  const names = (ids: readonly (typeof SERVICES)[number]["id"][]) => ids.map(serviceLabel).join(", ");
  const parts: string[] = [];
  if (t.failing.length) parts.push(`Does Not Open: ${names(t.failing)}`);
  if (t.open.length) parts.push(`Opens: ${names(t.open)}`);
  if (t.notApplicable.length) parts.push(`Not Installed / Proxy N/A: ${names(t.notApplicable)}`);
  base.push(`PC Services Checked (the PC that shows the cameras): ${parts.join(" | ")}`);

  const failing = t.failing.length > 0;
  let pcNetworkFine = false;
  const steps = [...base];
  let modemTried = false;
  if (failing) {
    // 5. the modem
    if (a.modem === "") return NOTHING;
    if (a.modem === "none") steps.push("Modem: The PC's connection does not go through a modem.");
    else {
      modemTried = true;
      steps.push(a.modem === "fixed" ? "Modem: The PC's connection goes through a modem; it was restarted and everything opens now." : "Modem: The PC's connection goes through a modem; it was restarted and something still does not open.");
    }
    pcNetworkFine = a.modem === "fixed";
  } else {
    if (!t.allAnswered) return NOTHING;
    pcNetworkFine = true;
  }

  // 6. what the viewer shows (only when the PC's network is fine)
  if (pcNetworkFine) {
    if (a.viewer === "no_picture") {
      steps.push("Viewer: connects to the DVR but the camera pictures are black / missing.");
      return {
        ready: true,
        verdict: "not_network",
        team: "Telecom",
        headline: "The viewer reaches the DVR but the pictures are black, so the network is fine.",
        advice: "The cameras' cables (or the cameras) are the suspect, which is Telecom's work. Please contact Telecom, and the administrator will also refer this incident to Telecom.",
        summaryLines: logOf(steps, "RESULT: NOT a network fault (everything installed opens on the PC and the viewer reaches the DVR). Cables from the cameras suspected — refer to Telecom (Camera issue)."),
      };
    }
    if (a.viewer !== "no_connect") return NOTHING;
    steps.push("Viewer: cannot connect to the DVR (offline / not found / connection error).");
  }

  // 7. a network fault is suspected: power at the network switch's place
  if (a.switchPower === "") return NOTHING;
  const whose = pcNetworkFine ? "the DVR's area" : "this PC's area";
  if (a.switchPower === "cut") {
    const pax = paxText(ctx.mrsPax);
    steps.push(`Power At The Network Switch's Place (${whose}): LOAD SHEDDING / power cut there.`);
    return {
      ready: true,
      verdict: "switch_power_cut",
      team: "MRS department",
      headline: "With load shedding where the network switch is, the network cannot work.",
      advice: `The network switch that serves ${whose} has no power, so the connection is lost there. Please contact the MRS department on ${pax} and ask them to restore the power. The network returns by itself when the power is back; look at the views again then. If it does not return, raise this incident and the C&IT network team will visit.`,
      summaryLines: logOf(steps, `RESULT: No power at the network switch of ${whose}, so the network is down there. User advised to contact MRS (${pax}) to restore the power. If the network does not return after the power is back, C&IT network team to visit.`),
    };
  }
  steps.push(a.switchPower === "on" ? `Power At The Network Switch's Place (${whose}): No load shedding / power cut there.` : `Power At The Network Switch's Place (${whose}): The person could not find out whether there is load shedding (worth asking MRS).`);
  if (pcNetworkFine) {
    return {
      ready: true,
      verdict: "dvr_unreachable",
      team: "C&IT network team",
      headline: "Your PC's network is fine, but the viewer cannot reach the DVR.",
      advice: "The DVR's own network cable or switch port may be faulty, or the DVR may be switched off. Please check that the DVR's power light is on. The C&IT network team will check the DVR's network link. Please give the exact place and a contact number you will answer.",
      summaryLines: logOf(steps, "RESULT: The PC's network is fine but the DVR cannot be reached. DVR's LAN cable / switch port / power suspected — C&IT network team to check the DVR's link; if that is fine, refer to Telecom."),
    };
  }
  return {
    ready: true,
    verdict: "network",
    team: "C&IT network team",
    headline: "Something does not open on that PC, so the network is the suspect.",
    advice: `The same network carries the camera views to the PC. ${modemTried ? "Restarting the modem did not help, so the fault is further on. " : ""}The C&IT network team will visit the area to find the network fault. Please give the exact place and a contact number you will answer.`,
    summaryLines: logOf(steps, `RESULT: Network suspected (the PC itself cannot open everything${modemTried ? "; the modem was restarted without effect" : ""}). C&IT network team to visit.`),
  };
}
