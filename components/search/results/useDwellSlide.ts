"use client";

// components/search/results/useDwellSlide.ts
//
// THE SLIDE OF THE RESULTS TABLE. The table has more columns than a window can show, so its right end is hidden. When the mouse RESTS on a row for a moment (DWELL_MS), the whole table slides left, just far enough to show its right end fully, and when the mouse leaves the table it slides back.
// The wait is not a browser default (a plain CSS :hover answers at once), so it is made here: entering a row only starts a timer, leaving the row cancels it. A mouse passing over rows on its way somewhere else therefore moves nothing; only a mouse that stays does. Once the table has slid, moving to another row keeps it slid (every row stays under its own heading, because the heading row slides with them).
// Only where there is a mouse to hover with: on a touch screen (hover: none) nothing slides and the box scrolls sideways with the finger instead. The keyboard: moving focus into a row slides at once (no waiting), leaving the table with focus slides back. Reduced motion: the CSS turns the glide off, the table simply moves.
import * as React from "react";

/** How long the mouse must rest on a row before the table slides, in milliseconds. */
export const DWELL_MS = 350;

export function useDwellSlide() {
  const box = React.useRef<HTMLDivElement>(null);
  const table = React.useRef<HTMLTableElement>(null);
  const timer = React.useRef<number | null>(null);
  const [shift, setShift] = React.useState(0);

  const cancel = React.useCallback(() => {
    if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; }
  }, []);
  const slide = React.useCallback(() => {
    cancel();
    if (!box.current || !table.current) return;
    setShift(Math.max(0, table.current.scrollWidth - box.current.clientWidth));
  }, [cancel]);
  const back = React.useCallback(() => { cancel(); setShift(0); }, [cancel]);
  React.useEffect(() => cancel, [cancel]);

  const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

  return {
    boxRef: box,
    tableRef: table,
    /** how far the table is slid now, in pixels (0 = at rest) */
    shift,
    boxProps: {
      onPointerLeave: back,
      onBlur: (e: React.FocusEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) back(); },
    },
    rowProps: {
      onPointerEnter: () => { if (shift > 0 || !canHover()) return; cancel(); timer.current = window.setTimeout(slide, DWELL_MS); },
      onPointerLeave: cancel,
      onFocus: slide,
    },
  };
}
