// lib/self-check-way-out.ts
//
// THE WAY OUT OF A SELF-CHECK, written once (my request, 2026-12-28; the CCTV check had none, the Network and the Biometric checks each had their own copy). Pure: no screen, no database. The screen is components/raise/shared/SelfCheckWayOut.tsx.
// A standard user who cannot run the guided check now (another PC, no phone at hand) may choose "Request Visit Directly" (Biometric: "Request Support Directly"), type an optional note, tick the box "I cannot do these checks now" and raise the incident without the check. The incident's description then carries only:
//     <the check's header>
//     Selection: Request Visit Directly (user declined / unable to run self-checks).
//     Requestor Note: <the note, when there is one>
// lib/raise-journey.ts reads exactly that line back as "direct" (it counts only the line the check itself writes), and lib/troubleshooting.ts then leaves the admin to do and record the troubleshooting on the phone. An admin or a sup-admin has NO way out (lib/phone-call.ts: noWayOut): the screen does not show it, and a draft saved on one goes back to the check.
// Which checks have it: Network, Biometric (BAMS) and CCTV, through this file. (The SAP GUI installation check has its own one-press "Skip & Raise Directly" with its own log, lib/sap-gui.ts.) The EPMS and SRM checks ask one question only, so they have nothing to skip.

import { noWayOut } from "./phone-call";
import { CCTV_HEAD } from "./cctv-triage";

export type WayOutMode = "guided" | "skip_visit";

/** The three answers of the way out, as the drafts keep them. */
export interface WayOutAnswers {
  mode: WayOutMode;
  skipConfirmed: boolean;
  skipNote: string;
}

export const INITIAL_WAY_OUT: WayOutAnswers = { mode: "guided", skipConfirmed: false, skipNote: "" };

/** The checks that have the way out. */
export type WayOutKind = "network" | "biometric" | "cctv";

/** What each check writes: its log's header, and the words of the selection line. The "Selection: Request (Visit|Support) Directly" start is what lib/raise-journey.ts recognises: do not change it. */
export const WAY_OUT_LOG: Record<WayOutKind, { head: string; selection: string }> = {
  network: { head: "=== Guided Connectivity Self-Check ===", selection: "Selection: Request Visit Directly (user declined / unable to run self-checks)." },
  biometric: { head: "=== Guided Biometric Self-Check ===", selection: "Selection: Request Support Directly (user declined / unable to complete self-checks)." },
  cctv: { head: CCTV_HEAD, selection: "Selection: Request Visit Directly (user declined / unable to run self-checks)." },
};

export interface WayOutState {
  /** The form may go on: the person has ticked the box. */
  isReadyToProceed: boolean;
  /** The lines added to the description (none until the box is ticked). */
  summaryLines: string[];
}

/** What the check tells the form while the person is on the way out. */
export function wayOutState(kind: WayOutKind, a: Pick<WayOutAnswers, "skipConfirmed" | "skipNote">): WayOutState {
  const log = WAY_OUT_LOG[kind];
  const note = a.skipNote.trim();
  return { isReadyToProceed: a.skipConfirmed, summaryLines: a.skipConfirmed ? [log.head, log.selection, ...(note ? [`Requestor Note: ${note}`] : [])] : [] };
}

/** The answers read back from a saved draft; an admin or sup-admin gets the check back (no way out), a draft from before the way out existed has none. */
export function readWayOut(draft: Partial<WayOutAnswers> | null | undefined, isAdmin: boolean): WayOutAnswers {
  const mode: WayOutMode = draft?.mode === "skip_visit" && !noWayOut(isAdmin) ? "skip_visit" : "guided";
  return { mode, skipConfirmed: Boolean(draft?.skipConfirmed), skipNote: draft?.skipNote ?? "" };
}
