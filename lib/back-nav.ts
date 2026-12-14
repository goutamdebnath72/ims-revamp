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

/** The part of the browser's Navigation API that is read here (Chrome, Edge, Firefox, Safari: entries of THIS site only). */
export interface NavigationLike {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
}

/**
 * True when the entry just before the current one in the browser's own history is a real page of this app that going back can show.
 * This is read from the browser, not guessed: a page that replaced itself (sign-in, "resume", a filter change) leaves no extra entry, and the guess below would call it one.
 * Not a page to go back to: no entry before, another site, the sign-in page, a route that only redirects, or the very address that is shown now (going back would change nothing).
 */
export function pageBefore(nav: NavigationLike, hereHref: string): boolean {
  const index = nav.currentEntry?.index ?? -1;
  if (index < 1) return false;
  const before = nav.entries()[index - 1]?.url;
  if (!before) return false;
  try {
    const a = new URL(before);
    const b = new URL(hereHref);
    if (a.origin !== b.origin) return false;
    if (a.pathname === "/login" || a.pathname.startsWith("/enter") || a.pathname.startsWith("/api/")) return false;
    return !(a.pathname === b.pathname && a.search === b.search);
  } catch {
    return false;
  }
}

/** "history": go back with the browser; otherwise the fallback address to go to. The browser's own history decides when it can be asked; otherwise the layout's memory of the pages shown. */
export function backTarget(fallback: string): "history" | string {
  const nav = (globalThis as { navigation?: NavigationLike }).navigation;
  const here = (globalThis as { location?: { href?: string } }).location?.href;
  if (nav && here) return pageBefore(nav, here) ? "history" : fallback;
  return cameFromInApp ? "history" : fallback;
}

/** For tests only: forget everything (a fresh tab). */
export function resetBackNav(): void {
  last = "";
  cameFromInApp = false;
}
