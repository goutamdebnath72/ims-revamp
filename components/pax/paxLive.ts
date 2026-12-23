"use client";

// components/pax/paxLive.ts
// THE PAX CARDS FOLLOW THE DIRECTORY LIVE (my rule, 2026-12-22): when the intranet's PAX editor has saved a change, the card for that number must go away by itself: no refresh, no jerk.
//   1. THE SIGNAL: the intranet tab that this tab opened posts one message when it has saved (dsp-intranet src/lib/pax/admin/tellIms.ts, the same word below). It is accepted only from the intranet's own address.
//   2. THE FALLBACK: when no signal can come (the intranet tab was opened some other way, or closed), the page looks again by itself when the tab is looked at again and every half minute while it is open (usePaxCheck).
// Everybody who shows PAX cards (the page, the number on the sidebar) listens here: the message is read ONCE and passed on inside this window as an event.
import * as React from "react";

/** The one word of the message. The intranet writes the same word (src/lib/pax/admin/tellIms.ts). */
export const PAX_SAVED_SIGNAL = "dsp-pax-directory-changed";
const CHANGED = "ims:pax-changed";
const COUNTED = "ims:pax-counted";

export function announcePaxChanged(): void {
  window.dispatchEvent(new Event(CHANGED));
}

/** Calls `cb` whenever the directory is known to have changed. Returns the stop function. */
export function onPaxChanged(cb: () => void): () => void {
  window.addEventListener(CHANGED, cb);
  return () => window.removeEventListener(CHANGED, cb);
}

/** The page tells the sidebar how many cards wait, after it has looked, so that the number and the cards always agree. */
export function announcePaxCount(count: number): void {
  window.dispatchEvent(new CustomEvent<number>(COUNTED, { detail: count }));
}

export function onPaxCount(cb: (count: number) => void): () => void {
  const handler = (e: Event) => cb(Number((e as CustomEvent<number>).detail) || 0);
  window.addEventListener(COUNTED, handler);
  return () => window.removeEventListener(COUNTED, handler);
}

/** Reads the intranet's message (only from its own address) and passes it on. Mounted once, where the sidebar is. */
export function useIntranetSignal(intranetOrigin: string | null): void {
  React.useEffect(() => {
    if (!intranetOrigin) return;
    const read = (e: MessageEvent) => {
      if (e.origin === intranetOrigin && (e.data as { type?: unknown } | null)?.type === PAX_SAVED_SIGNAL) announcePaxChanged();
    };
    window.addEventListener("message", read);
    return () => window.removeEventListener("message", read);
  }, [intranetOrigin]);
}
