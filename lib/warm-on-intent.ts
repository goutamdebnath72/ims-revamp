// lib/warm-on-intent.ts
// FETCH AHEAD WHEN A PERSON SHOWS INTENT (my rule, 2026-12-22: a page should not start to ask for its data only after it has opened). A pointer coming to a link, a finger touching it, or the keyboard focusing it comes a quarter of a second or more before the click;
// that time is used to start the request, so the page opens with its data (or the request is already half done). One module for the three events and for "not again and again", used by the sidebar (lib/nav-warm.ts) and by every link to an incident (lib/incident-warm.ts).

/** The three events that come before a click, as props to spread on a link or a button. */
export function intentProps(warm: () => void) {
  return { onPointerEnter: warm, onFocus: warm, onTouchStart: warm } as const;
}

const lastDone = new Map<string, number>();

/** Runs `warm` unless it already ran for this key within `everyMs` (a pointer going back and forth over a link must not ask again and again). */
export function warmOnce(key: string, everyMs: number, warm: () => void, now: number = Date.now()): boolean {
  const before = lastDone.get(key);
  if (before !== undefined && now - before < everyMs) return false;
  lastDone.set(key, now);
  warm();
  return true;
}
