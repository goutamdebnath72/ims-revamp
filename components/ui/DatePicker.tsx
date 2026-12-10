"use client";

import * as React from "react";
import { CalendarDays, X } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { DateTime } from "luxon";
import { cn } from "dsp-shared/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

export interface DatePickerProps {
  label?: string;
  value: DateTime | null;
  onChange: (value: DateTime | null) => void;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "Select date",
  compact = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const selectedDate =
    value && value.isValid ? value.toJSDate() : undefined;

  const handleSelect = (date: Date | undefined) => {
    if (!date) {
      onChange(null);
    } else {
      onChange(
        DateTime.fromJSDate(date).setZone("Asia/Kolkata").startOf("day")
      );
    }
    setOpen(false);
  };

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <span className={cn("mb-1.5 block font-semibold text-ink", compact ? "text-xs" : "text-sm")}>
          {label}
        </span>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        {/* the clear button sits BESIDE the trigger, not inside it: a button inside a button cannot be reached by a keyboard or read by a screen reader */}
        <div className="relative">
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={label ? `${label}: ${value && value.isValid ? value.toFormat("dd MMM yyyy") : placeholder}` : undefined}
              className={cn(
                "field flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl pl-3.5 text-left text-ink transition hover:border-primary-500/45",
                value ? "pr-10" : "pr-3.5",
                compact ? "h-10 text-sm" : "h-12 text-base"
              )}
            >
              <span className="flex min-w-0 items-center gap-2 truncate">
                <CalendarDays className="size-4 shrink-0 text-ink-soft" />
                <span className={cn("truncate", !value && "text-ink-soft")}>
                  {value && value.isValid ? value.toFormat("dd MMM yyyy") : placeholder}
                </span>
              </span>
            </button>
          </PopoverTrigger>
          {value && (
            <button
              type="button"
              aria-label="Clear date"
              onClick={() => onChange(null)}
              className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-ink-soft transition hover:bg-primary-500/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <PopoverContent
          align="start"
          className="w-auto min-w-[18.5rem] p-3"
        >
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={handleSelect}
            defaultMonth={selectedDate}
            classNames={{
              root: "text-ink",
              months: "flex flex-col",
              month: "space-y-3",
              month_caption: "relative flex items-center justify-between px-1",
              caption_label: "font-heading text-sm font-bold text-ink",
              nav: "flex items-center gap-1",
              button_previous:
                "grid size-7 cursor-pointer place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-primary-500/10 hover:text-ink",
              button_next:
                "grid size-7 cursor-pointer place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-primary-500/10 hover:text-ink",
              month_grid: "w-full border-collapse",
              weekdays: "grid grid-cols-7",
              weekday:
                "py-1 text-center text-[0.6875rem] font-semibold uppercase text-ink-soft",
              week: "mt-1 grid grid-cols-7",
              day: "p-0.5 text-center",
              day_button:
                "mx-auto grid size-8 cursor-pointer place-items-center rounded-lg text-xs font-medium text-ink transition hover:bg-primary-500/15",
              selected:
                "[&>button]:bg-primary-600 [&>button]:font-bold [&>button]:text-white [&>button]:hover:bg-primary-700",
              today: "[&>button]:ring-1 [&>button]:ring-primary-500",
              outside: "opacity-40",
              disabled: "pointer-events-none opacity-30",
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
