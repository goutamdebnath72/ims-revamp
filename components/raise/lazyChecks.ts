// components/raise/lazyChecks.ts
//
// THE RAISE PAGE LOADS FAST BECAUSE THE FIVE BIG CHECKS ARE NOT IN ITS FIRST DOWNLOAD (my rule, 2026-12-20: the page took long to open on Vercel). Only one of them is ever on the screen, for the incident type chosen, but their code
// (about 300 KB of source: Network, Biometric, CCTV, the need checks, SAP GUI install) was all sent with the form before the first field showed. Now each is a separate piece, fetched when it is used; and `preloadChecks()` (called once the form
// stands on the screen and the browser is idle) fetches them quietly, so that choosing a type shows its check at once, as before. They are drawn on the browser only (ssr: false): they show nothing until a type is chosen anyway.
import dynamic from "next/dynamic";
import { isBiometricIncidentType, isCctvIncidentType, isConnectivityIncidentType, isEpmsIncidentType, isSapGuiInstallIncidentType, isSrmIncidentType } from "@/components/raise/constants";

const network = () => import("@/components/raise/connectivity/NetworkTroubleshooter").then((m) => m.NetworkTroubleshooter);
const biometric = () => import("@/components/raise/biometric/BiometricTroubleshooter").then((m) => m.BiometricTroubleshooter);
const cctv = () => import("@/components/raise/cctv/CctvTroubleshooter").then((m) => m.CctvTroubleshooter);
const epms = () => import("@/components/raise/need/NeedCheck").then((m) => m.EpmsTroubleshooter);
const srm = () => import("@/components/raise/need/NeedCheck").then((m) => m.SrmTroubleshooter);
const sapGui = () => import("@/components/raise/sapgui/SapGuiInstallTroubleshooter").then((m) => m.SapGuiInstallTroubleshooter);

export const NetworkTroubleshooter = dynamic(network, { ssr: false });
export const BiometricTroubleshooter = dynamic(biometric, { ssr: false });
export const CctvTroubleshooter = dynamic(cctv, { ssr: false });
export const EpmsTroubleshooter = dynamic(epms, { ssr: false });
export const SrmTroubleshooter = dynamic(srm, { ssr: false });
export const SapGuiInstallTroubleshooter = dynamic(sapGui, { ssr: false });

// ---- which check does an incident type need ----
type CheckKey = "network" | "biometric" | "cctv" | "need" | "sapgui";
const LOADERS: Record<CheckKey, () => Promise<unknown>> = { network, biometric, cctv, need: epms, sapgui: sapGui };

/** The check an incident type shows, or null when it has none. */
function checkKeyFor(typeName?: string | null): CheckKey | null {
  if (isConnectivityIncidentType(typeName)) return "network";
  if (isBiometricIncidentType(typeName)) return "biometric";
  if (isCctvIncidentType(typeName)) return "cctv";
  if (isSrmIncidentType(typeName) || isEpmsIncidentType(typeName)) return "need";
  if (isSapGuiInstallIncidentType(typeName)) return "sapgui";
  return null;
}

/** Starts the download of the check that this incident type needs, now. Safe to call many times (the browser fetches a piece once). */
export function preloadCheckFor(typeName?: string | null): void {
  const key = checkKeyFor(typeName);
  if (key) void LOADERS[key]().catch(() => {});
}

// ---- the check of the last visit, fetched before anything asks for it ----
// A person who returns to a saved incident (after a restart, within the saved-work time) would otherwise wait for: the page, then the saved draft, then, only after the draft was drawn, the code of its check. I keep the NAME OF THE CHECK (one word, nothing about the person
// or the incident) in this browser when the form is saved, and fetch that check's code at once on the next visit: from the sign-in page while it decides where to go, and from the form before the draft has come back.
const HINT_KEY = "ims.lastCheck";

/** Called by the form whenever the incident type changes. */
export function rememberCheckFor(typeName?: string | null): void {
  if (typeof window === "undefined" || !String(typeName ?? "").trim()) return; // an empty type is the form just opening: keep what the last visit left
  try {
    const key = checkKeyFor(typeName);
    if (key) window.localStorage.setItem(HINT_KEY, key);
    else window.localStorage.removeItem(HINT_KEY);
  } catch {
    // a browser that refuses storage just loses this speed-up
  }
}

/** Fetches the check of the last visit, if any. */
export function preloadRememberedCheck(): void {
  if (typeof window === "undefined") return;
  try {
    const key = window.localStorage.getItem(HINT_KEY) as CheckKey | null;
    if (key && key in LOADERS) void LOADERS[key]().catch(() => {});
  } catch {
    // see above
  }
}

/** Fetches the code of every check ahead, one after the other, when the browser is idle. Safe to call more than once. */
let started = false;
export function preloadChecks(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
  const loaders: Array<() => Promise<unknown>> = [network, biometric, cctv, epms, srm, sapGui];
  const run = () => { loaders.reduce((p, load) => p.then(() => load()).catch(() => {}), Promise.resolve() as Promise<unknown>); };
  if (w.requestIdleCallback) w.requestIdleCallback(run); else window.setTimeout(run, 1500);
}
