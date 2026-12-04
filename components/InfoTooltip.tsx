"use client";

import * as React from "react";
import { Tooltip } from "@/components/ui";

export interface InfoTooltipProps {
  title: React.ReactNode;
  children: React.ReactNode;
  placement?: "top" | "top-start" | "bottom" | "left" | "right";
  className?: string;
}

export default function InfoTooltip({
  title,
  children,
  placement = "top",
  className,
}: InfoTooltipProps) {
  const side =
    placement === "top-start"
      ? "top"
      : placement === "bottom" || placement === "left" || placement === "right"
        ? placement
        : "top";
  const align = placement === "top-start" ? "start" : "center";

  return (
    <Tooltip
      content={title}
      side={side}
      align={align}
      sideOffset={8}
      className={
        className ??
        "max-w-[21rem] rounded-2xl border border-sky-500/25 bg-gradient-to-br from-sky-50/95 via-white/95 to-white/98 p-3.5 text-[0.75rem] leading-relaxed text-ink shadow-[0_1rem_2.5rem_-0.75rem_rgb(3_105_161/0.25)] backdrop-blur-xl dark:border-sky-400/30 dark:from-sky-950/95 dark:via-[#0b1f33]/95 dark:to-[#071420]/98 dark:text-ink dark:shadow-[0_1.25rem_2.75rem_-0.75rem_rgb(0_0_0/0.8)]"
      }
      arrowClassName="fill-sky-50 dark:fill-[#0b1f33]"
    >
      {children}
    </Tooltip>
  );
}
