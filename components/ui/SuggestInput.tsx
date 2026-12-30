"use client";

// components/ui/SuggestInput.tsx
// A text box that may be typed in freely, with a chevron at its end that lists earlier answers to pick from (the list appears only when there are `suggestions`). Choosing one fills the box through `onPick`; the list is as wide as the box. Built on Input and Popover, so it looks and behaves like the rest of the form.
import * as React from "react";
import { Popover as RadixPopover } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { Input, type InputProps } from "./Input";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./Popover";

export interface SuggestInputProps extends InputProps {
  suggestions: readonly string[];
  onPick: (value: string) => void;
  /** what the chevron is called for a screen reader, e.g. "Show places you used before" */
  suggestionsLabel: string;
}

export const SuggestInput = React.forwardRef<HTMLInputElement, SuggestInputProps>(({ suggestions, onPick, suggestionsLabel, value, endAdornment, ...props }, ref) => {
  const [open, setOpen] = React.useState(false);
  const chevron = suggestions.length > 0 && (
    <PopoverTrigger asChild>
      <button type="button" aria-label={suggestionsLabel} aria-haspopup="true" aria-expanded={open} className="dsp-tap press -mr-2 grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-primary-500/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
    </PopoverTrigger>
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <RadixPopover.Anchor asChild>
        <div>
          <Input ref={ref} value={value} endAdornment={chevron || endAdornment} {...props} />
        </div>
      </RadixPopover.Anchor>
      <PopoverContent align="start" sideOffset={6} className="thin-scroll max-h-[min(16rem,50dvh)] w-[var(--radix-popper-anchor-width)] overflow-y-auto rounded-2xl p-1.5" onOpenAutoFocus={(e) => e.preventDefault()}>
        <ul aria-label={suggestionsLabel} className="m-0 list-none p-0">
          {suggestions.map((s) => {
            const on = s === value;
            return (
              <li key={s}>
                <PopoverClose asChild>
                  <button type="button" onClick={() => onPick(s)} className={cn("press flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-primary-500/10 focus-visible:bg-primary-500/10 focus-visible:outline-none", on ? "text-ink" : "text-ink-soft hover:text-ink")}>
                    <span className="min-w-0 break-words">{s}</span>
                    {on && <Check className="size-4 shrink-0 text-primary-600 dark:text-primary-300" aria-hidden />}
                  </button>
                </PopoverClose>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
});
SuggestInput.displayName = "SuggestInput";
