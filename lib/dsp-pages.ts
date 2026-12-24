// lib/dsp-pages.ts
//
// "IS ANY SPECIFIC PAGE OF dsp.com NOT OPENING?" (my rule from the C&IT owner, 2026-12-21): the last question of the Network / DSP.COM check when every item opens (www.dsp.com, SAP, iLink, Internet).
// Before it, a person whose dsp.com opened but whose employee search did not had no way on: all items were "Opens" and the check stopped. Three answers:
//   none       every page opens: nothing more to check, the person goes on and describes the problem
//   universal  Universal Search (the employee search of the old dsp.com) does not open: the hosts file of the PC lacks its addresses; SAPLIFELINE.exe, run as administrator, fills it (the same file the SAP GUI install check gives)
//   other      one or more other pages do not open (not the whole of dsp.com): the proxy Exceptions are wrong; clear the browser history, set the proxy as per the guide, restart the PC if wished
// "Universal Search" is not an incident type of its own: a person picks DSP.COM APPLICATIONS, so this question lives once in the shared check, and works for every type that shows it.
// Pure: no screen, no database; lib/dsp-pages.test.ts guards it.

import { PROXY_EXCEPTIONS_VALUE } from "./windows-proxy";

export type PagesAnswer = "" | "none" | "universal" | "other";
/** After the remedy: do the pages open now? */
export type PagesOutcome = "" | "resolved" | "still";

export const PAGES_QUESTION = "Is any specific page(s) of dsp.com not opening?";
export const PAGES_NONE = { title: "No, every page opens", note: "Nothing on dsp.com fails to open." } as const;
export const PAGES_UNIVERSAL = { title: "Universal Search (the employee search) does not open", note: "The other pages of dsp.com open properly." } as const;
export const PAGES_OTHER = { title: "Another or some other page(s) of dsp.com does not open", note: "Not the whole of dsp.com, and not Universal Search." } as const;

/** The check asks the question only when everything the PC was asked to open does open: the person's own answers on the four items, none failing, all answered. */
export function pagesQuestionShown(input: { pcStarts: boolean; allAnswered: boolean; failing: number; open: number }): boolean {
  return input.pcStarts && input.allAnswered && input.failing === 0 && input.open > 0;
}

/** Is the check at its end (the person may go on to the form)? "none", or a remedy tried and the pages still not opening. A remedy that worked is not an end: the person does not raise an incident. */
export function pagesReady(answer: PagesAnswer, outcome: PagesOutcome): boolean {
  if (answer === "none") return true;
  return (answer === "universal" || answer === "other") && outcome === "still";
}

export const pagesResolved = (answer: PagesAnswer, outcome: PagesOutcome): boolean => (answer === "universal" || answer === "other") && outcome === "resolved";

/** The lines of the incident log for this question (the numbering is the caller's). */
export function pagesLogLines(answer: PagesAnswer, outcome: PagesOutcome, downloaded: boolean): string[] {
  if (answer === "none") return ["dsp.com Pages Checked: Every page of dsp.com opens; no specific page is failing."];
  if (answer === "universal") {
    return [
      "dsp.com Pages Checked: Universal Search (the employee search) does not open; the other pages open.",
      `SAPLIFELINE Run: Offered the SAPLIFELINE download (downloaded: ${downloaded ? "Yes" : "No"}), to run as administrator (it fills the hosts file of the PC with the addresses Universal Search needs)${outcome === "still" ? " — Universal Search still does not open." : "."}`,
    ];
  }
  if (answer === "other") {
    return [
      "dsp.com Pages Checked: One or more other page(s) of dsp.com do not open (not Universal Search, not the whole of dsp.com).",
      "Browser History Cleared: All-time browsing data deleted (Ctrl+H -> Delete browsing data -> All time).",
      `Windows Proxy Exceptions Set: As per the guide (${PROXY_EXCEPTIONS_VALUE}); PC restart optional${outcome === "still" ? " — the page(s) still do not open." : "."}`,
    ];
  }
  return [];
}

/** The last line of the log: why the person goes on to raise the incident. */
export function pagesConclusion(answer: PagesAnswer): string {
  return answer === "none"
    ? "Final Confirmation: Every item and every page opens; the person describes the problem below."
    : "Final Confirmation: Confirmed issue persists after checks — proceed for C&IT / Executive action.";
}

/** The conclusion of the log when a page (or Universal Search) of dsp.com still does not open after the steps; "" when everything opens (nothing is concluded then, so the admin still checks by phone before any referral). */
export function pagesResult(answer: PagesAnswer): string {
  return answer === "none" ? "" : "RESULT: A page of dsp.com still does not open after the steps above — C&IT / Executive action needed.";
}

/**
 * The section the page returns to after a sign-in or a restart: the step the person was on (the one that glows), not the top of the question.
 * "Other page": history, then proxy, then the question at the end; "Universal Search": the download, then the question. The steps are told apart by what the person has already done (the guides closed, the file downloaded).
 */
export function pagesAnchor(answer: PagesAnswer, done: { historySeen: boolean; proxySeen: boolean; downloaded: boolean }): string {
  const base = "raise-anchor-dsp-pages";
  if (answer === "other") return !done.historySeen ? `${base}-history` : !done.proxySeen ? `${base}-proxy` : `${base}-result`;
  if (answer === "universal") return done.downloaded ? `${base}-result` : `${base}-lifeline`;
  return base;
}
