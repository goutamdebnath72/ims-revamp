"use client";

// components/raise/guide/StepGallery.tsx
//
// THE ONE PLACE where a picture guide's steps are shown AND behave. Every guide (proxy, Firefox, history, uninstall, SMS, and any later one) puts its list of GuideStep into this and gets the same thing:
//   - its own scroll pane and the step cards in a grid;
//   - the click behaviour of every picture, the same for the first card and the last: a click opens the picture ENLARGED in a modal above the screen (dsp-shared PictureModal: as large as the screen allows, always in the picture's own
//     aspect ratio, the red marks drawn on it as in the card); a click on the picture again, a click outside it, the cross or Escape closes it, and the pane is exactly where it was (nothing in the pane moves).
// A guide never owns enlarging state, a scroll pane or a modal of its own. The modal is opened from inside the guide's pop-up, so the two are layered correctly (Escape closes the picture only).
// The state lives inside the pop-up's content, so it starts fresh every time the pop-up (or the tab holding the gallery) is opened.

import * as React from "react";
import { PictureModal } from "dsp-shared/PictureModal";
import { cn } from "dsp-shared/cn";
import { GuideImage } from "./GuideImage";
import { StepCard } from "./StepCard";
import type { GuideStep } from "./types";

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
  const [open, setOpen] = React.useState<GuideStep | null>(null);
  // The step stays in `shown` while the modal fades out, so that the picture does not vanish before the layer does.
  const shown = React.useRef<GuideStep | null>(null);
  if (open) shown.current = open;
  const step = open ?? shown.current;

  return (
    <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1 [overflow-anchor:none]">
      <div className={cn("grid items-start gap-4 pb-1", gridClass)}>
        {steps.map((item) => (
          <StepCard key={item.step} item={item} natural={natural} onOpen={() => setOpen(item)} className={cardClassName?.(item)} />
        ))}
      </div>
      {step && (
        <PictureModal
          open={open !== null}
          onOpenChange={(o) => { if (!o) setOpen(null); }}
          width={step.imageWidth}
          height={step.imageHeight}
          title={`Step ${step.step}: ${step.title}`}
          caption={step.caption}
        >
          <GuideImage step={step} fit="modal" />
        </PictureModal>
      )}
    </div>
  );
}
