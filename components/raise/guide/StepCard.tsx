"use client";

// components/raise/guide/StepCard.tsx
//
// One step of a picture guide: badge + title + Zoom button, the screenshot, and the caption.
// natural = true shows the picture at its own aspect ratio and never larger than its real size; otherwise it sits in a fixed-height frame (good for a row of small cards).

import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { GuideStep } from "./types";

export function StepCard({
  item,
  isZoomed,
  onZoom,
  natural = false,
  className,
}: {
  item: GuideStep;
  isZoomed: boolean;
  onZoom: () => void;
  /** true: show the picture at its own aspect ratio, as wide as the card allows */
  natural?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-panel/80 p-3 transition",
        isZoomed
          ? "border-primary-500 ring-2 ring-primary-500/35"
          : item.step === 1
            ? "border-cyan-500/55 ring-1 ring-cyan-500/25 dark:border-cyan-400/50"
            : "border-line hover:border-primary-500/45",
        className
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-2 text-[0.875rem] font-extrabold text-ink">
          <span
            className={cn(
              "grid size-7 place-items-center rounded-full text-[0.8125rem] font-extrabold shadow-sm",
              item.badgeClass
            )}
          >
            {item.step}
          </span>
          {item.title}
        </span>
        <button
          type="button"
          onClick={onZoom}
          title="Enlarge image"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[0.75rem] font-semibold text-primary-600 hover:bg-primary-500/10 dark:text-sky-300"
        >
          <Maximize2 className="size-3.5" />
          Zoom
        </button>
      </div>

      <button
        type="button"
        onClick={onZoom}
        className={cn(
          "group relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-300/70 bg-slate-100/90 p-2 dark:border-slate-700 dark:bg-slate-900/70",
          !natural && "h-[21rem] sm:h-[23rem]"
        )}
      >
        <Image
          src={item.imageSrc}
          alt={item.imageAlt}
          width={item.imageWidth}
          height={item.imageHeight}
          style={natural ? { maxWidth: item.imageWidth } : undefined}
          className={cn(
            "rounded-md shadow-sm transition-transform duration-200 group-hover:scale-[1.02]",
            natural
              ? "h-auto w-full"
              : "h-auto max-h-full w-auto max-w-full object-contain"
          )}
        />
      </button>

      <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-soft">
        {item.caption}
      </p>
    </div>
  );
}
