// components/raise/lazyChecks.ts
//
// THE RAISE PAGE LOADS FAST BECAUSE THE FIVE BIG CHECKS ARE NOT IN ITS FIRST DOWNLOAD (my rule, 2026-12-20: the page took long to open on Vercel). Only one of them is ever on the screen, for the incident type chosen, but their code
// (about 300 KB of source: Network, Biometric, CCTV, the need checks, SAP GUI install) was all sent with the form before the first field showed. Now each is a separate piece, fetched when it is used; and `preloadChecks()` (called once the form
// stands on the screen and the browser is idle) fetches them quietly, so that choosing a type shows its check at once, as before. They are drawn on the browser only (ssr: false): they show nothing until a type is chosen anyway.
import dynamic from "next/dynamic";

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
