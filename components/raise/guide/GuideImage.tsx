"use client";

// components/raise/guide/GuideImage.tsx
//
// A guide screenshot with its red marks on top. The three places a step picture is shown (equal-height card frame, natural-size card, the enlarged modal) all use this, so the marks can never be left off one of them.

import Image from "next/image";
import { cn } from "dsp-shared/cn";
import { GuideMarks } from "./GuideMarks";
import type { GuideStep } from "./types";

export type GuideImageFit = "frame" | "natural" | "modal";

export function GuideImage({
  step,
  fit,
  className,
}: {
  step: Pick<GuideStep, "imageSrc" | "imageAlt" | "imageWidth" | "imageHeight" | "marks" | "base">;
  /** frame: fills its (fixed-height) parent. natural: as wide as the parent allows, never above its real size. modal: fills the box of the enlarged view (dsp-shared PictureModal), which already has the picture's own aspect ratio; the original file is shown, not a resized copy. */
  fit: GuideImageFit;
  className?: string;
}) {
  const { imageSrc, imageAlt, imageWidth, imageHeight, marks, base } = step;
  return (
    <div
      className={cn(
        "relative",
        fit === "frame" && "h-full w-full",
        fit === "natural" && "w-full",
        fit === "modal" && "h-full w-full",
        className
      )}
      style={fit === "natural" ? { maxWidth: imageWidth } : undefined}
    >
      <Image
        src={imageSrc}
        alt={imageAlt}
        width={imageWidth}
        height={imageHeight}
        unoptimized={fit === "modal"}
        className={cn(
          "rounded-md shadow-sm",
          fit === "frame" && "h-full w-full object-contain",
          fit === "natural" && "h-auto w-full",
          fit === "modal" && "h-full w-full rounded-none object-contain shadow-none"
        )}
      />
      <GuideMarks marks={marks} imageWidth={imageWidth} imageHeight={imageHeight} base={base} />
    </div>
  );
}
