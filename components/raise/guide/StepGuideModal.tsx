"use client";

// components/raise/guide/StepGuideModal.tsx
//
// A reusable pop-up that shows a picture guide: header, optional intro box (keys to press, values to copy), the steps with click-to-zoom, and an optional footer note.
// A new guide only needs its list of GuideStep (see ChromeUninstallGuideModal.tsx): no layout code.

import * as React from "react";
import { BookOpenCheck, Check } from "lucide-react";
import {
  Button,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { StepCard } from "./StepCard";
import type { GuideStep } from "./types";
import { useStepZoom } from "./useStepZoom";
import { ZoomPanel } from "./ZoomPanel";

export interface StepGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  steps: GuideStep[];
  /** Icon in the header badge. */
  icon?: React.ReactNode;
  /** Box above the steps: keys to press, values to copy, a warning. */
  intro?: React.ReactNode;
  /** Green note at the bottom left. */
  footerNote?: React.ReactNode;
  /** Show every picture at its own aspect ratio (default true). false = equal-height frames. */
  natural?: boolean;
  /** Width of the pop-up, e.g. "w-[min(64rem,calc(100vw-1.5rem))]". */
  widthClass?: string;
  /** Columns of the step grid. */
  gridClass?: string;
}

export function StepGuideModal({
  open,
  onOpenChange,
  title,
  description,
  steps,
  icon,
  intro,
  footerNote,
  natural = true,
  widthClass = "w-[min(64rem,calc(100vw-1.5rem))]",
  gridClass = "grid-cols-1",
}: StepGuideModalProps) {
  const { zoomed, toggle, clear, isZoomed } = useStepZoom();

  return (
    <DialogRoot
      open={open}
      onOpenChange={(next) => {
        if (!next) clear();
        onOpenChange(next);
      }}
    >
      <DialogContent className={cn("flex max-h-[94dvh] flex-col overflow-hidden p-5 sm:p-6", widthClass)}>
        <DialogHeader className="mb-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-300">
              {icon ?? <BookOpenCheck className="size-5" />}
            </span>
            <div>
              <DialogTitle className="text-xl sm:text-2xl">{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {intro && <div className="mb-3.5 shrink-0">{intro}</div>}

        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1">
          <ZoomPanel step={zoomed} onClose={clear} />
          <div className={cn("grid items-start gap-4 pb-1", gridClass)}>
            {steps.map((item) => (
              <StepCard
                key={item.step}
                item={item}
                natural={natural}
                isZoomed={isZoomed(item)}
                onZoom={() => toggle(item)}
              />
            ))}
          </div>
        </div>

        <DialogFooter className="mt-3 shrink-0 items-center justify-between gap-3 border-t border-line/60 pt-3">
          {footerNote ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3 py-1.5 text-[0.8125rem] font-semibold text-emerald-950 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
              <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <span>{footerNote}</span>
            </div>
          ) : (
            <span />
          )}
          <DialogClose asChild>
            <Button type="button" variant="primary">
              Done Checking
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
