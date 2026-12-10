"use client";

import * as React from "react";
import { Popover as RadixPopover } from "radix-ui";
import { cn } from "dsp-shared/cn";

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverClose = RadixPopover.Close;

export const PopoverContent = React.forwardRef<
  React.ComponentRef<typeof RadixPopover.Content>,
  React.ComponentPropsWithoutRef<typeof RadixPopover.Content>
>(({ className, align = "end", sideOffset = 8, ...props }, ref) => (
  <RadixPopover.Portal>
    <RadixPopover.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-line bg-card-solid p-4 text-ink shadow-[0_1.5rem_3rem_-1rem_rgb(0_0_0/0.35)] focus:outline-none",
        className
      )}
      {...props}
    />
  </RadixPopover.Portal>
));
PopoverContent.displayName = "PopoverContent";
