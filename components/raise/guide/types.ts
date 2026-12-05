// components/raise/guide/types.ts
//
// One step of a picture guide: a numbered badge, a title, a screenshot (with its real size, so it is always shown at its own aspect ratio) and a caption.
// Every visual guide in the app (proxy, uninstall Chrome, ...) is just a list of these, shown by <StepGuideModal /> or by the pieces in this folder.

import type * as React from "react";

export interface GuideStep {
  step: number;
  title: string;
  /** Tailwind classes for the round number badge (colour). */
  badgeClass: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  caption: React.ReactNode;
}
