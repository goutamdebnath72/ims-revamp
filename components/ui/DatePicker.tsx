"use client";

// The date box of the dashboard filters. Its calendar is the one shared calendar of the three apps (dsp-shared DateCalendar, opened by CalendarPopover), the one from the video I was given (my request, 2026-12-28).
import * as React from "react";
import { CalendarDays, X } from "lucide-react";
import { DateTime } from "luxon";
import { cn } from "dsp-shared/cn";
import CalendarPopover from "dsp-shared/CalendarPopover";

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
  const [byKey, setByKey] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  const close = React.useCallback(() => setOpen(false), []);

  const picked = value && value.isValid ? value.toISODate() : null;

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <span className={cn("mb-1.5 block font-semibold text-ink", compact ? "text-xs" : "text-sm")}>
          {label}
        </span>
      )}
      {/* the clear button sits BESIDE the trigger, not inside it: a button inside a button cannot be reached by a keyboard or read by a screen reader */}
      <div className="relative" ref={box}>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(e) => {
            setByKey(e.detail === 0);
            setOpen((o) => !o);
          }}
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
        {value && (
          <button
            type="button"
            aria-label="Clear date"
            onClick={() => onChange(null)}
            className="dsp-tap absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-ink-soft transition hover:bg-primary-500/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <CalendarPopover
        anchor={box}
        open={open}
        onClose={close}
        focusOnOpen={byKey}
        value={picked ?? undefined}
        onPick={(d) => onChange(DateTime.fromISO(d, { zone: "Asia/Kolkata" }).startOf("day"))}
      />
    </div>
  );
}
