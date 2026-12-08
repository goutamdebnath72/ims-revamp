// lib/back-nav.ts
//
// WHERE THE BACK BUTTON GOES. The back button of a page takes the person to the page they came from when they came from another page of this app, and to a sensible parent page (the "fallback") when they did not: a link opened in a new tab, a bookmark, a reload. Using the browser's own history for that would, in a tab that had been on some other site before, leave the app altogether.
// The layout reports every address it shows to `noteNavigation`; once a second, different address has been shown there is a page of the app to go back to. (Plain functions and one small module-level memory, no screen in here: tested by lib/back-nav.test.ts.)

let last = "";
let cameFromInApp = false;

/** The layout calls this with the address on every change of page. */
export function noteNavigation(url: string): void {
  if (last && last !== url) cameFromInApp = true;
  last = url;
}

/** True when an earlier page of the app can be gone back to. */
export function canGoBackInApp(): boolean {
  return cameFromInApp;
}

/** "history": go back with the browser; otherwise the fallback address to go to. */
export function backTarget(fallback: string): "history" | string {
  return cameFromInApp ? "history" : fallback;
}

/** For tests only: forget everything (a fresh tab). */
export function resetBackNav(): void {
  last = "";
  cameFromInApp = false;
}
