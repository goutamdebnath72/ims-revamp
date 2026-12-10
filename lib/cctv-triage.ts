// lib/cctv-triage.ts
//
// THE LOGIC OF THE "CCTV" INCIDENT TYPE, pure (no screen, no database): what the person answers on the Raise page and what the administrator is told. The screen is components/raise/cctv/CctvTroubleshooter.tsx.
//
// How a camera view reaches a screen: each camera's cable goes to the back of the DVR; one network cable leaves the front of the DVR and goes to a PC or to a large TV. So a view can be lost in two different places:
//   - the NETWORK between the DVR and the screen (then the C&IT network team goes to the area), or
//   - the CABLES from the cameras, or a camera (then it is Telecom's work, and the administrator refers the incident to Telecom).
// The questions, in order:
//   1. Are ALL the cameras not showing, or only SOME?  A network fault takes every view away; one dead camera is its cable or the camera itself -> Telecom, nothing else to ask.
//   2. (All cameras) Where does the DVR's network cable go: a PC or a TV?
//   3. (PC) The same four checks as the Network self-check (lib/connectivity-services.ts): does www.dsp.com, SAP, iLink and Internet open on that PC?
//        something does not open -> the network is the suspect -> C&IT network team;   everything that is installed opens -> the network is fine -> the cameras' cables -> Telecom.
//      (TV) A TV cannot be used to test anything, so there is nothing to ask: the network team looks at the network first and, when it is fine, the administrator refers the incident to Telecom.
// The result is a verdict line and a short log, added to the incident's description (like the other self-checks), so the administrator sees at once where to send it. Nothing here moves the incident by itself: the administrator refers it to Telecom with the usual button.

import { INITIAL_SERVICE_STATUS, SERVICES, serviceLabel, tallyServices, type ServiceStatuses } from "./connectivity-services";

export type CctvScope = "" | "all" | "some";
export type CctvLink = "" | "pc" | "tv";

export interface CctvAnswers {
  scope: CctvScope;
  link: CctvLink;
  services: ServiceStatuses;
}

export const INITIAL_CCTV_ANSWERS: CctvAnswers = { scope: "", link: "", services: INITIAL_SERVICE_STATUS };

/** Why the view is lost, as far as the answers can tell. "" = not enough answers yet. */
export type CctvVerdict =
  | ""
  | "camera_or_cable" // only some cameras are lost
  | "network" // all cameras lost and something on the PC does not open
  | "not_network" // all cameras lost and everything on the PC opens
  | "tv_unchecked"; // all cameras lost and the DVR is on a TV

export type CctvTeam = "C&IT network team" | "Telecom" | "C&IT network team, then Telecom";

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

export function cctvTriage(a: CctvAnswers): CctvTriage {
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

  if (a.link === "tv") {
    return {
      ready: true,
      verdict: "tv_unchecked",
      team: "C&IT network team, then Telecom",
      headline: "A TV cannot be used to check the network.",
      advice: "Nothing can be tested from a TV, so the network team will look at the network first. If the network is found fine, the administrator will refer this to Telecom (cameras' cables). Please give the exact place and a contact number you will answer.",
      summaryLines: [HEAD, SCOPE_LINE.all, "2. DVR Output: The DVR's front network cable goes to a TV — no self-check is possible.", "RESULT: Cannot self-check. C&IT network team to check the network first; if the network is fine, refer to Telecom (cameras' cables)."],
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
    return `3. PC Services Checked (the PC the DVR is connected to): ${parts.join(" | ")}`;
  };
  const link = "2. DVR Output: The DVR's front network cable goes to a PC.";

  if (t.failing.length > 0) {
    return {
      ready: true,
      verdict: "network",
      team: "C&IT network team",
      headline: "Something does not open on that PC, so the network is the suspect.",
      advice: "The same network carries the camera views to the PC. The C&IT network team will visit the area to find the network fault. Please give the exact place and a contact number you will answer.",
      summaryLines: [HEAD, SCOPE_LINE.all, link, pcLine(), "RESULT: Network suspected (the PC itself cannot open everything). C&IT network team to visit."],
    };
  }
  if (t.allAnswered) {
    return {
      ready: true,
      verdict: "not_network",
      team: "Telecom",
      headline: "Everything opens on that PC, so the network is fine.",
      advice: "The cameras' cables (or the cameras) are the suspect, which is Telecom's work. Please contact Telecom, and the administrator will also refer this incident to Telecom.",
      summaryLines: [HEAD, SCOPE_LINE.all, link, pcLine(), "RESULT: NOT a network fault (everything installed opens on the PC). Cables from the cameras suspected — refer to Telecom (Camera issue)."],
    };
  }
  return NOTHING;
}
