"use client";

// components/search/results/useRowPeek.ts
//
// THE PEEK OF THE RESULTS TABLE. The table shows the columns that fit; the two support-side names (Call received by, Last comment by) are held back. When the mouse RESTS on a row for a moment (DWELL_MS), only THAT row opens a strip under itself with those names; the header and every other row stay exactly where they are, so nothing ever loses its place under its heading. Leaving the table closes the strip.
// The wait is not a browser default (a plain CSS :hover answers at once), so it is made here: entering a row only starts a timer, leaving the row cancels it. A mouse passing over rows on its way somewhere else therefore opens nothing. Once a strip is open, resting on another row moves the strip there.
// Where there is no mouse to hover with (hover: none, a touch screen) every row shows its strip all the time. The keyboard: moving focus into a row opens its strip at once, leaving the table with focus closes it. Reduced motion: the CSS turns the glide off.
import * as React from "react";

/** How long the mouse must rest on a row before its strip opens, in milliseconds. */
export const DWELL_MS = 350;

export function useRowPeek() {
  const timer = React.useRef<number | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [touch, setTouch] = React.useState(false);

  React.useEffect(() => {
    const q = window.matchMedia("(hover: none)");
    setTouch(q.matches);
    const on = () => setTouch(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);

  const cancel = React.useCallback(() => {
    if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; }
  }, []);
  const close = React.useCallback(() => { cancel(); setOpenId(null); }, [cancel]);
  React.useEffect(() => cancel, [cancel]);

  return {
    /** the row whose strip is open now (null = none) */
    openId,
    /** a touch screen: every strip is shown */
    touch,
    boxProps: {
      onPointerLeave: close,
      onBlur: (e: React.FocusEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close(); },
    },
    rowProps: (id: string) => ({
      onPointerEnter: () => { if (touch || openId === id) return; cancel(); timer.current = window.setTimeout(() => { timer.current = null; setOpenId(id); }, DWELL_MS); },
      onPointerLeave: cancel,
      onFocus: () => { cancel(); setOpenId(id); },
    }),
  };
}
