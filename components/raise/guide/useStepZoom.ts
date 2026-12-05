"use client";

// components/raise/guide/useStepZoom.ts
//
// Click-to-zoom state shared by every picture guide: which step (if any) is shown enlarged.

import * as React from "react";
import type { GuideStep } from "./types";

const same = (a: GuideStep | null, b: GuideStep) =>
  a !== null && a.step === b.step && a.imageSrc === b.imageSrc;

export function useStepZoom() {
  const [zoomed, setZoomed] = React.useState<GuideStep | null>(null);
  const toggle = React.useCallback(
    (item: GuideStep) => setZoomed((cur) => (same(cur, item) ? null : item)),
    []
  );
  const clear = React.useCallback(() => setZoomed(null), []);
  const isZoomed = (item: GuideStep) => same(zoomed, item);
  return { zoomed, toggle, clear, isZoomed };
}
