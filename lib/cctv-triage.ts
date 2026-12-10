// lib/cctv-triage.ts
//
// THE LOGIC OF THE "CCTV" INCIDENT TYPE, pure (no screen, no database): what the person answers on the Raise page and what the administrator is told. The screen is components/raise/cctv/CctvTroubleshooter.tsx.
//
// THE SETUP (as the owner confirmed it, 2026-12-10): each camera's cable goes to the back of the DVR. The DVR then gives the pictures out in TWO separate ways:
//   - a VIDEO cable (HDMI / VGA / AV) straight to a TV or monitor: the network is NOT involved in this view at all;
//   - a LAN cable (RJ45, at the back) to the network switch: a PC on the DSP network opens the DVR through viewer software or a browser, so the network IS involved in this view.
// So a view can be lost in different places: the network (the C&IT network team goes to the area), or the cameras' cables / the cameras / the DVR itself (Telecom's work; the administrator refers the incident to Telecom).
// The questions, in order:
//   1. Are ALL the cameras not showing, or only SOME?  A network fault, or a dead DVR, takes every view away; one dead camera is its cable or the camera itself -> Telecom, nothing else to ask.
//   2. (All cameras) Is there LOAD SHEDDING (a power cut) at the place where the DVR is?  The DVR is usually far from the person who reports, and a power cut there is the commonest reason that every view is gone, so it is asked before anything else.
//        yes -> nothing else can work: the person rings the MRS department (its PAX numbers come from the PAX directory, lib/mrs-pax.ts) to have the power put right;  no, or "could not find out" -> the questions below.
//   3. (All cameras, power not cut) How are the views seen: on a PC (viewer software / browser, over the network) or on a TV / monitor plugged into the DVR?
//        TV / monitor -> the network cannot be the cause -> Telecom; the person is told the two things they can check themselves (the screen's input, the DVR's power light).
//   4. (PC) The same four checks as the Network self-check (lib/connectivity-services.ts): does www.dsp.com, SAP, iLink and Internet open on that PC?
//        something does not open -> the PC's network is the suspect -> C&IT network team.
//   5. (PC, everything opens) What does the viewer show?
//        it cannot connect to the DVR -> the PC's network is fine, so the DVR's own LAN cable / switch port / power is the suspect -> C&IT network team;
//        it connects but the pictures are black -> the network is fine -> the cameras' cables -> Telecom.
// The result is a verdict line and a short log, added to the incident's description (like the other self-checks), so the administrator sees at once where to send it. Nothing here moves the incident by itself: the administrator refers it to Telecom with the usual button.

import { INITIAL_SERVICE_STATUS, SERVICES, serviceLabel, tallyServices, type ServiceStatuses } from "./connectivity-services";

export type CctvScope = "" | "all" | "some";
/** How the camera views are seen: "pc" = viewer software / browser over the network; "screen" = a TV or monitor plugged into the DVR. */
export type CctvLink = "" | "pc" | "screen";
/** What the viewer on the PC shows when the PC's own network is fine. */
export type CctvViewer = "" | "no_connect" | "no_picture";
/** Load shedding (a power cut) at the place of the DVR: "cut" = yes; "on" = no, the power is on there; "unknown" = the person could not find out. */
export type CctvPower = "" | "cut" | "on" | "unknown";

export interface CctvAnswers {
  scope: CctvScope;
  link: CctvLink;
  services: ServiceStatuses;
  viewer: CctvViewer;
  power: CctvPower;
}

export const INITIAL_CCTV_ANSWERS: CctvAnswers = { scope: "", link: "", services: INITIAL_SERVICE_STATUS, viewer: "", power: "" };

/** What the verdict may need from outside the answers: the MRS department's PAX numbers (lib/mrs-pax.ts), when they could be read. */
export interface CctvContext {
  mrsPax?: readonly string[];
}

/** Why the view is lost, as far as the answers can tell. "" = not enough answers yet. */
export type CctvVerdict =
  | ""
  | "camera_or_cable" // only some cameras are lost
  | "power_cut" // all cameras lost and the place of the DVR has load shedding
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

const SCOPE_LINE: Record<Exclude<CctvScope, "">, string> = {
  all: "1. Cameras Affected: ALL the cameras of this DVR show no view.",
  some: "1. Cameras Affected: Only SOME of the cameras show no view (the others of this DVR are fine).",
};

const HEAD = "=== CCTV Self-Check (Sequential Log) ===";

/** The verdict alone, for the places that only need the word. */
export function cctvVerdict(a: CctvAnswers): CctvVerdict {
  return cctvTriage(a).verdict;
}

const POWER_LINE: Record<Exclude<CctvPower, "" | "cut">, string> = {
  on: "2. Power At The DVR's Place: No load shedding / power cut there.",
  unknown: "2. Power At The DVR's Place: The person could not find out whether there is load shedding (worth asking the people there, or MRS).",
};

export function cctvTriage(a: CctvAnswers, ctx: CctvContext = {}): CctvTriage {
  if (a.scope === "some") {
    return {
      ready: true,
      verdict: "camera_or_cable",
      team: "Telecom",
      headline: "Only some cameras are lost, so this is not a network fault.",
      advice: "A network fault takes every view away. When only some cameras are lost, the cable of that camera, or the camera itself, is the suspect. Please say in the description which cameras are not showing; the administrator will refer this to Telecom, and you may also contact Telecom directly.",
      summaryLines: [HEAD, SCOPE_LINE.some, "RESULT: NOT a network fault (a network fault would take every view). Camera cable / camera suspected — refer to Telecom (Camera issue)."],
    };
  }
  if (a.scope !== "all") return NOTHING;

  if (a.power === "cut") {
    const numbers = (ctx.mrsPax ?? []).filter(Boolean);
    const pax = numbers.length ? `PAX ${numbers.join(" / ")}` : "their PAX number (it is in the PAX directory)";
    return {
      ready: true,
      verdict: "power_cut",
      team: "MRS department",
      headline: "With load shedding at the DVR's place, the DVR and the cameras cannot work.",
      advice: `Please contact the MRS department on ${pax} and ask them to restore the power at the DVR's place. When the power is back the DVR needs a few minutes to start; look at the views again then. If they do not return, raise this incident.`,
      summaryLines: [HEAD, SCOPE_LINE.all, "2. Power At The DVR's Place: LOAD SHEDDING / power cut there.", `RESULT: No power at the DVR's place, so no camera view is possible. User advised to contact MRS (${pax}) to restore the power. Not a network or Telecom fault until the power is back.`],
    };
  }
  if (a.power !== "on" && a.power !== "unknown") return NOTHING;
  const powerLine = POWER_LINE[a.power];

  if (a.link === "screen") {
    return {
      ready: true,
      verdict: "direct_screen",
      team: "Telecom",
      headline: "A TV or monitor plugged into the DVR does not use the network, so this is not a network fault.",
      advice: "Please check two things: the TV / monitor is switched on and set to the right input (HDMI, VGA or AV), and the DVR's power light is on. If both are fine, the DVR, the cameras or their cables are the suspect, which is Telecom's work: the administrator will refer this incident to Telecom, and you may also contact Telecom directly.",
      summaryLines: [HEAD, SCOPE_LINE.all, powerLine, "3. Views Seen On: a TV / monitor plugged straight into the DVR (HDMI / VGA / AV) — the network is not involved in this view.", "RESULT: NOT a network fault. DVR / cameras / their cables suspected — refer to Telecom (Camera issue)."],
    };
  }
  if (a.link !== "pc") return NOTHING;

  const t = tallyServices(a.services);
  const names = (ids: readonly (typeof SERVICES)[number]["id"][]) => ids.map(serviceLabel).join(", ");
  const pcLine = () => {
    const parts: string[] = [];
    if (t.failing.length) parts.push(`Does Not Open: ${names(t.failing)}`);
    if (t.open.length) parts.push(`Opens: ${names(t.open)}`);
    if (t.notApplicable.length) parts.push(`Not Installed / Proxy N/A: ${names(t.notApplicable)}`);
    return `4. PC Services Checked (the PC that shows the cameras): ${parts.join(" | ")}`;
  };
  const link = "3. Views Seen On: a PC (viewer software / browser over the network).";

  if (t.failing.length > 0) {
    return {
      ready: true,
      verdict: "network",
      team: "C&IT network team",
      headline: "Something does not open on that PC, so the network is the suspect.",
      advice: "The same network carries the camera views to the PC. The C&IT network team will visit the area to find the network fault. Please give the exact place and a contact number you will answer.",
      summaryLines: [HEAD, SCOPE_LINE.all, powerLine, link, pcLine(), "RESULT: Network suspected (the PC itself cannot open everything). C&IT network team to visit."],
    };
  }
  if (!t.allAnswered) return NOTHING;

  if (a.viewer === "no_connect") {
    return {
      ready: true,
      verdict: "dvr_unreachable",
      team: "C&IT network team",
      headline: "Your PC's network is fine, but the viewer cannot reach the DVR.",
      advice: "The DVR's own network cable or switch port may be faulty, or the DVR may be switched off. Please check that the DVR's power light is on. The C&IT network team will check the DVR's network link. Please give the exact place and a contact number you will answer.",
      summaryLines: [HEAD, SCOPE_LINE.all, powerLine, link, pcLine(), "5. Viewer: cannot connect to the DVR (offline / not found / connection error).", "RESULT: The PC's network is fine but the DVR cannot be reached. DVR's LAN cable / switch port / power suspected — C&IT network team to check the DVR's link; if that is fine, refer to Telecom."],
    };
  }
  if (a.viewer === "no_picture") {
    return {
      ready: true,
      verdict: "not_network",
      team: "Telecom",
      headline: "The viewer reaches the DVR but the pictures are black, so the network is fine.",
      advice: "The cameras' cables (or the cameras) are the suspect, which is Telecom's work. Please contact Telecom, and the administrator will also refer this incident to Telecom.",
      summaryLines: [HEAD, SCOPE_LINE.all, powerLine, link, pcLine(), "5. Viewer: connects to the DVR but the camera pictures are black / missing.", "RESULT: NOT a network fault (everything installed opens on the PC and the viewer reaches the DVR). Cables from the cameras suspected — refer to Telecom (Camera issue)."],
    };
  }
  return NOTHING;
}
