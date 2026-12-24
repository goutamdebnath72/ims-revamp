// lib/resumeCopy.ts
//
// THE WORDS of the "your work is saved" notice, in one place and in very simple English (the notice itself is components/raise/resume/ResumeAssurance.tsx).
// Show it ONLY where the person really has to leave this page: restart the PC, or close the browser. Not where the page can simply stay open (trying another browser alongside it)
// and not where nobody comes back to this form (signing out so a colleague raises the ticket); there use <ResumeHint variant="keep-open" /> or nothing.
// To add a new place: add a reason here, then put <ResumeAssurance reason="..." /> there. To change a sentence: change it here only.

import { DRAFT_TTL_HOURS, RESTART_PASS_MINUTES } from "./raiseDraftRules";

/** Why the person is leaving this page. */
export type LeaveReason = "restart-pc" | "close-browser";

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

/** Why a save failed: the person's connection ("network": the request never arrived) or our server ("server": it answered with an error, e.g. the drafts table is missing). The advice differs, so the notice must not blame the network for a server fault. */
export type SaveFailure = "network" | "server";

export const SAVE_ERROR_HINT: Record<SaveFailure, string> = {
  network: "Check your network, then try again.",
  server: "The server could not save it just now. Try again in a minute. If it keeps failing, keep this page open and finish raising the incident here.",
};

export interface LeaveCopy {
  /** What the person may do now ("You can restart your PC now."). */
  leaveLine: string;
  /** What happens when they come back. */
  comeBack: string;
  /** Whether the optional "skip sign-in" pass makes sense here (it works in the same browser, only after a restart or a browser close, and not after a sign-out). */
  canSkipSignIn: boolean;
}

const KEPT = `Your work is kept for ${DRAFT_TTL_HOURS} hours.`;
// Coming back always goes through the intranet: the IMS button asks for the password, and only then does IMS open the saved page (app/enter/route.ts).
const COME_BACK = "To come back here: open Chrome, go to www.dsp.com, click IMS and sign in with your password.";

export const LEAVE_COPY: Record<LeaveReason, LeaveCopy> = {
  "restart-pc": {
    leaveLine: "You can restart your PC now.",
    comeBack: `${COME_BACK} This page then opens at the same step. ${KEPT}`,
    canSkipSignIn: true,
  },
  "close-browser": {
    leaveLine: "You can close Chrome now.",
    comeBack: `${COME_BACK} This page then opens at the same step. ${KEPT}`,
    canSkipSignIn: false, // clearing the cookies signs the person out of Chrome anyway
  },
};

export const SAVE_HEADLINE: Record<"saved" | "saving" | "error", string> = {
  saved: "Your work is saved. You will not lose anything.",
  saving: "Saving your work. Please wait a moment.",
  error: "Your work is NOT saved yet. Please do not leave.",
};

export const SKIP_SIGN_IN_COPY = {
  button: `Skip sign-in for ${RESTART_PASS_MINUTES} minutes`,
  buttonWorking: "Please wait...",
  warning: `Use this only on your own PC. Anyone who opens IMS in this browser in the next ${RESTART_PASS_MINUTES} minutes can enter as you.`,
  /** Said before the button is pressed: signing out first cancels the pass (clearServerRestartPass), so the person must close or restart without signing out. */
  keepSignedIn: "Do not sign out of IMS before you close the tab or the browser, or restart the PC. If you sign out, this is cancelled.",
  armed: `Done. If you open IMS in this browser within ${RESTART_PASS_MINUTES} minutes, you may not need to sign in. Do not sign out: signing out cancels this.`,
};

/**
 * For the steps where the person is told to restart a PC because the NETWORK is down (total outage). Two real situations, told apart by whether THIS page can still save:
 *  - it can save: the form is on a working PC (usually a colleague's, as DSP advises) and the PC to restart is a different one. This page just stays open, nothing to reopen.
 *  - it cannot save: the network dropped on this very PC after the page loaded. Nothing can be saved or reopened until the network is back, so no loud "saved" promise.
 * "Saved" is said only when it is true.
 */
const RESTART_THAT_PC = "Restart the PC that has the problem.";
const STAY_HERE = "If you are filling this form on another PC, leave this page open here.";

export function networkStepHint(state: "saved" | "saving" | "error", failure: SaveFailure | null = null): string {
  if (state === "error" && failure === "server") {
    return `${RESTART_THAT_PC} This page could not save your answers just now, so do not close it. ${STAY_HERE}`;
  }
  if (state === "error") {
    return `This PC has lost the network too, so this page cannot save your latest answers. After the restart, when the network is back, open IMS and sign in. Your earlier answers are kept for ${DRAFT_TTL_HOURS} hours. You may need to answer the last few questions again.`;
  }
  const saved = state === "saved" ? " Your answers are saved." : "";
  return `${RESTART_THAT_PC} ${STAY_HERE}${saved} If you close this page, sign in again with the same sign-in and it opens at the same step. ${KEPT}`;
}

/** For steps where the person tries something ELSE (another browser) and the page does not need to be left: tell them to keep it open. The "if you close it" sentence is said only when it is true. */
export function keepOpenHint(state: "saved" | "saving" | "error"): string {
  const base = "You do not need to close this page. Keep it open here, try the other browser, then come back and carry on.";
  return state === "saved" ? `${base} If you do close it, sign in again and it opens at the same step. ${KEPT}` : base;
}

export const RETRY_SAVE_LABEL = "Try saving again";

/** The three looks of the notice. Anything not yet saved counts as "saving": the person must not be told "saved" too early. */
export function headlineState(state: SaveState): "saved" | "saving" | "error" {
  if (state === "saved") return "saved";
  if (state === "error") return "error";
  return "saving";
}
