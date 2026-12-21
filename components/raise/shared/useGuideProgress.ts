"use client";

// components/raise/shared/useGuideProgress.ts
//
// WHICH VISUAL GUIDES THE PERSON HAS OPENED AND CLOSED AGAIN, so the step that sent them there goes quiet and the next step takes the glow (components/raise/shared/StepCard.tsx).
// My rule, 2026-12-21: closing the guide of a step is the sign that the person has followed it; it only moves the highlight and writes nothing in the incident. No human behaviour can be forced by software, the screen only helps the person who follows the steps.
//   const guides = useGuideProgress();
//   <ClearHistoryStep done={guides.seen.history} … />
//   <ChromeHistoryGuideModal onOpenChange={(open) => { setOpen(open); if (!open) guides.mark("history"); }} />
// The two answers are saved with the draft (restore() reads them back). reset() starts again from the first step (when the person changes the answer that led to these steps).

import * as React from "react";

export type GuideKind = "proxy" | "history";

export type GuidesSeen = Record<GuideKind, boolean>;

const NONE: GuidesSeen = { proxy: false, history: false };

/** What is kept with the saved draft (a draft saved before this existed has none): read back as "nothing seen yet". */
export function readGuidesSeen(saved: Partial<GuidesSeen> | null | undefined): GuidesSeen {
  return { proxy: Boolean(saved?.proxy), history: Boolean(saved?.history) };
}

export function useGuideProgress() {
  const [seen, setSeen] = React.useState(NONE);
  const mark = React.useCallback((kind: GuideKind) => setSeen((s) => (s[kind] ? s : { ...s, [kind]: true })), []);
  const reset = React.useCallback(() => setSeen(NONE), []);
  /** Puts back what the saved draft held, so a person who returns after a sign-in or a restart finds the glow on the step where they left. */
  const restore = React.useCallback((saved: Partial<GuidesSeen> | null | undefined) => setSeen(readGuidesSeen(saved)), []);
  return { seen, mark, reset, restore };
}
