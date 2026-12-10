"use client";

import * as React from "react";
import { Tooltip as RadixTooltip } from "radix-ui";
import { cn } from "dsp-shared/cn";

export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  sideOffset = 6,
  className,
  arrowClassName,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
  arrowClassName?: string;
}) {
  return (
    <RadixTooltip.Provider delayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            align={align}
            sideOffset={sideOffset}
            className={cn(
              "z-50 max-w-xs rounded-xl border border-line bg-neutral-900 px-3 py-2 text-xs font-medium leading-relaxed text-white shadow-lg dark:bg-card-solid dark:text-ink",
              className
            )}
          >
            {content}
            <RadixTooltip.Arrow
              className={cn(
                "fill-neutral-900 dark:fill-card-solid",
                arrowClassName
              )}
            />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
