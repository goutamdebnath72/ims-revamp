"use client";

// components/raise/useAutoFill.ts
//
// KEEPS A FORM BOX FILLED WITH WHAT IS KNOWN, WITHOUT EVER TRAMPLING WHAT THE PERSON WROTE. `wanted` is what the box should hold now (it follows the person the incident is about, so it changes when they do);
//   - an empty box, or one still holding the value this hook put there earlier, takes the new `wanted` (so a number filled for one affected person never stays behind for the next);
//   - a box the person has typed in or cleared (`touched.current`) is left alone until the form is started over.
import * as React from "react";

export function useAutoFill(wanted: string, current: string, touched: React.RefObject<boolean>, apply: (value: string) => void): void {
  const lastAuto = React.useRef("");
  React.useEffect(() => {
    if (touched.current) return;
    if (wanted === current) {
      lastAuto.current = wanted;
      return;
    }
    if (current === "" || current === lastAuto.current) {
      lastAuto.current = wanted;
      apply(wanted);
    }
    // `apply` is re-made every render; the wanted value and the box's value are what matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, current]);
}
