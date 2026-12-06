"use client";

// components/raise/guide/StepGallery.tsx
//
// THE ONE PLACE where a picture guide's steps are shown AND behave. Every guide (proxy, Firefox, history, uninstall, SMS, and any later one) puts its list of GuideStep into this and gets the same thing:
//   - its own scroll pane, the step cards in a grid, and the enlarged view (ZoomPanel) above them;
//   - the click behaviour of every picture, the same for the first card and the last: a click zooms in, a click on the picture again (in its card or in the enlarged view) zooms out;
//   - the scrolling that belongs to that behaviour: the enlarged view sits at the top of the pane, so a card lower down brings the pane to the top to show it, and zooming out brings the pane back to where it was.
// A guide never owns zoom state, a scroll pane or a ZoomPanel of its own; if it did, a card the person clicked far down the page would open its enlarged view out of sight.
// The pane and the state live inside the pop-up's content, so they start fresh every time the pop-up (or the tab holding the gallery) is opened.

import * as React from "react";
import { cn } from "@/lib/cn";
import { StepCard } from "./StepCard";
import type { GuideStep } from "./types";
import { useStepZoom } from "./useStepZoom";
import { ZoomPanel } from "./ZoomPanel";

export interface StepGalleryProps {
  steps: GuideStep[];
  /** Show every picture at its own aspect ratio (default true). false = equal-height frames. */
  natural?: boolean;
  /** Tailwind classes of the step grid (columns). */
  gridClass?: string;
  /** Extra classes for one card (to place it in the grid). */
  cardClassName?: (step: GuideStep) => string | undefined;
}

export function StepGallery({ steps, natural = true, gridClass = "grid-cols-1", cardClassName }: StepGalleryProps) {
  const { zoomed, toggle, clear, isZoomed } = useStepZoom();
  const paneRef = React.useRef<HTMLDivElement>(null);
  const before = React.useRef<{ zoomed: GuideStep | null; top: number }>({ zoomed: null, top: 0 });

  // The position is taken at the click, before the enlarged view is put in (it would push the pane's content down, and the browser would move the scroll position with it).
  const onZoom = (item: GuideStep) => {
    if (!zoomed && paneRef.current) before.current.top = paneRef.current.scrollTop;
    toggle(item);
  };

  // Zoomed in (or to another picture): bring the enlarged view, at the top of the pane, into sight. Zoomed out: go back to where the pane was.
  React.useLayoutEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (zoomed) pane.scrollTo({ top: 0, behavior });
    else if (before.current.zoomed) pane.scrollTo({ top: before.current.top, behavior });
    before.current.zoomed = zoomed;
  }, [zoomed]);

  return (
    <div ref={paneRef} className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1 [overflow-anchor:none]">
      <ZoomPanel step={zoomed} onClose={clear} />
      <div className={cn("grid items-start gap-4 pb-1", gridClass)}>
        {steps.map((item) => (
          <StepCard
            key={item.step}
            item={item}
            natural={natural}
            isZoomed={isZoomed(item)}
            onZoom={() => onZoom(item)}
            className={cardClassName?.(item)}
          />
        ))}
      </div>
    </div>
  );
}
