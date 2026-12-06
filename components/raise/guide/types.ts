// components/raise/guide/types.ts
//
// One step of a picture guide: a numbered badge, a title, a screenshot (with its real size, so it is always shown at its own aspect ratio) and a caption.
// Every red mark on a screenshot comes from `marks` and is drawn by GuideMarks.tsx, so one change there restyles every guide.
// Every visual guide in the app (proxy, uninstall Chrome, ...) is just a list of these, shown by <StepGuideModal /> or by the pieces in this folder.

import type * as React from "react";

/** A spot on the screenshot the person must click or look at, in the picture's OWN pixels (the same scale as imageWidth/imageHeight). Drawn by <GuideMarks /> in the one shared red style. */
export interface GuideMark {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ellipse instead of rounded rectangle (a round button or avatar). */
  round?: boolean;
  /** Show the mouse pointer on it (default true). Switch off for an area that is only to be checked, not clicked. */
  pointer?: boolean;
}

/** The picture's base colour. It decides whether the marked area carries a red tinge and a white edge (see GuideMarks.tsx): light pictures do, dark pictures do not. */
export type GuideBase = "light" | "dark";

export interface GuideStep {
  step: number;
  title: string;
  /** Tailwind classes for the round number badge (colour). */
  badgeClass: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  /** Base colour of the screenshot: "light" (white windows, the default) or "dark" (dark-mode phone/Chrome/Firefox shots). */
  base?: GuideBase;
  caption: React.ReactNode;
  /** Red marks over the picture: the places to click. The screenshot file itself stays clean. */
  marks?: GuideMark[];
}
