"use client";

// components/raise/guide/GuideImage.tsx
//
// A guide screenshot with its red marks on top. The three places a step picture is shown (equal-height card frame, natural-size card, zoom panel) all use this, so the marks can never be left off one of them.

import Image from "next/image";
import { cn } from "@/lib/cn";
import { GuideMarks } from "./GuideMarks";
import type { GuideStep } from "./types";

export type GuideImageFit = "frame" | "natural" | "zoom";

export function GuideImage({
  step,
  fit,
  className,
}: {
  step: Pick<GuideStep, "imageSrc" | "imageAlt" | "imageWidth" | "imageHeight" | "marks" | "base">;
  /** frame: fills its (fixed-height) parent. natural: as wide as the parent allows, never above its real size. zoom: as large as the panel allows. */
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
        fit === "zoom" && "inline-flex max-w-full",
        className
      )}
      style={fit === "natural" ? { maxWidth: imageWidth } : undefined}
    >
      <Image
        src={imageSrc}
        alt={imageAlt}
        width={imageWidth}
        height={imageHeight}
        className={cn(
          "rounded-md shadow-sm",
          fit === "frame" && "h-full w-full object-contain",
          fit === "natural" && "h-auto w-full",
          fit === "zoom" && "h-auto max-h-[62dvh] w-auto max-w-full rounded-lg object-contain"
        )}
      />
      <GuideMarks marks={marks} imageWidth={imageWidth} imageHeight={imageHeight} base={base} />
    </div>
  );
}
