"use client";

// components/raise/guide/ZoomPanel.tsx
//
// The enlarged view of one step (picture + caption) that opens above the step cards. A click on the enlarged picture zooms back out (the same toggle as the picture in its card).

import { X } from "lucide-react";
import { GuideImage } from "./GuideImage";
import type { GuideStep } from "./types";

export function ZoomPanel({ step, onClose }: { step: GuideStep | null; onClose: () => void }) {
  if (!step) return null;
  return (
    <div className="mb-4 rounded-2xl border border-primary-500/35 bg-slate-950/90 p-3.5 text-white shadow-lg">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-sky-300">
          Step {step.step}: {step.title}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
        >
          <X className="size-3.5" />
          Close Zoom
        </button>
      </div>
      <button
        type="button"
        onClick={onClose}
        title="Click the picture to zoom out"
        className="flex w-full cursor-zoom-out justify-center overflow-auto rounded-xl bg-slate-900 p-2"
      >
        <GuideImage step={step} fit="zoom" />
      </button>
      <p className="mt-2.5 text-center text-xs text-slate-200">{step.caption}</p>
    </div>
  );
}
