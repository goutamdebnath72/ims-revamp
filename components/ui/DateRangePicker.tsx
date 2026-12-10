"use client";

// components/ui/DateRangePicker.tsx
// ONE CONTROL FOR A PERIOD (instead of a start box and an end box): a button that says the period in words and opens a list of usual ranges, "Custom range" and "Any time".
// "Custom range" shows two calendars, From and To, each with its OWN month arrows (so any two months can be shown side by side, years apart if need be). Press the first day in From and the last day in To, then Apply. A quick range sets it at once; "Any time" clears it. Dates are Indian-time days (Luxon), as in the rest of the app.
// Written with no IMS import except the kit, so that it can move to dsp-shared the day a second app needs it.
import * as React from "react";
import { CalendarRange, X } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { DateTime } from "luxon";
import { cn } from "dsp-shared/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

export interface PeriodValue { start: DateTime | null; end: DateTime | null }
export interface PeriodPreset { key: string; label: string; start: DateTime; end: DateTime }

const ZONE = "Asia/Kolkata";
const day = (d: Date) => DateTime.fromJSDate(d).setZone(ZONE).startOf("day");
const sameDay = (a: DateTime | null, b: DateTime) => Boolean(a) && a!.hasSame(b, "day");

const navButton = "grid size-7 cursor-pointer place-items-center rounded-lg border border-line text-ink transition hover:bg-primary-500/10 [&_svg]:fill-current";
const itemButton = "w-full cursor-pointer whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm font-semibold transition hover:bg-primary-500/12 focus-visible:outline-2 focus-visible:outline-primary-500";

/** One calendar of the custom range: one month, its own arrows, one picked day (`selected`), the chosen range shown as a tint. */
function MonthPick({ title, selected, range, onPick }: { title: string; selected: Date | undefined; range: { from?: Date; to?: Date }; onPick: (d: Date) => void }) {
  const [month, setMonth] = React.useState<Date>(selected ?? new Date());
  return (
    <div className="relative">
      <p className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-ink-soft">{title}</p>
      <DayPicker
        mode="single"
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        onSelect={(_, clicked) => { onPick(clicked); }}
        modifiers={{ between: range.from && range.to ? { after: range.from, before: range.to } : [] }}
        modifiersClassNames={{ between: "bg-primary-500/15 [&>button]:rounded-none" }}
        classNames={{
          root: "text-ink",
          months: "relative",
          month: "space-y-3",
          month_caption: "flex h-7 items-center justify-center px-9",
          caption_label: "font-heading text-sm font-bold text-ink",
          nav: "absolute inset-x-0 top-0 z-10 flex items-center justify-between",
          button_previous: navButton,
          button_next: navButton,
          month_grid: "w-full border-collapse",
          weekdays: "grid grid-cols-7",
          weekday: "py-1 text-center text-[0.6875rem] font-semibold uppercase text-ink-soft",
          week: "mt-1 grid grid-cols-7",
          day: "p-0 text-center",
          day_button: "mx-auto grid size-9 cursor-pointer place-items-center rounded-xl text-xs font-medium text-ink transition hover:bg-primary-500/15",
          today: "[&>button]:ring-1 [&>button]:ring-primary-500",
          outside: "opacity-35",
          selected: "[&>button]:bg-primary-600 [&>button]:font-bold [&>button]:text-white [&>button]:hover:bg-primary-700",
        }}
      />
    </div>
  );
}

export function DateRangePicker({ label, value, onChange, presets, text, className }: { label: string; value: PeriodValue; onChange: (value: PeriodValue) => void; presets: PeriodPreset[]; /** the period in words, for the button */ text: string; className?: string }) {
  const [open, setOpen] = React.useState(false);
  const [custom, setCustom] = React.useState(false);
  const [from, setFrom] = React.useState<Date | undefined>(undefined);
  const [to, setTo] = React.useState<Date | undefined>(undefined);
  const hasValue = Boolean(value.start || value.end);
  const isPreset = presets.some((p) => sameDay(value.start, p.start) && sameDay(value.end, p.end));

  // opening: a range that is none of the quick ones opens straight on the two calendars, showing it
  const show = (o: boolean) => {
    setOpen(o);
    if (!o) return;
    setCustom(hasValue && !isPreset);
    setFrom(value.start?.toJSDate());
    setTo((value.end ?? value.start)?.toJSDate());
  };
  const pick = (v: PeriodValue) => { onChange(v); setOpen(false); };
  // a first day later than the last (or the other way round) empties the other end, so the two never cross
  const pickFrom = (d: Date) => { setFrom(d); if (to && day(to) < day(d)) setTo(undefined); };
  const pickTo = (d: Date) => { setTo(d); if (from && day(from) > day(d)) setFrom(undefined); };
  const apply = () => { if (from && to) pick({ start: day(from), end: day(to) }); };

  return (
    <Popover open={open} onOpenChange={show}>
      <div className={cn("relative", className)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`${label}: ${text}`}
            className={cn("press inline-flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-2xl border pl-3.5 text-left text-sm font-semibold transition hover:border-primary-500/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500",
              hasValue ? "border-primary-500/55 bg-primary-500/12 pr-10 text-ink" : "border-line bg-card-solid/50 pr-3.5 text-ink-soft")}
          >
            <CalendarRange className="size-4 shrink-0" aria-hidden />
            <span className="truncate"><span className="font-medium">{label} · </span>{text}</span>
          </button>
        </PopoverTrigger>
        {hasValue && (
          <button type="button" aria-label="Any time" onClick={() => pick({ start: null, end: null })} className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-ink-soft transition hover:bg-primary-500/15 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
            <X className="size-3.5" />
          </button>
        )}
      </div>
      <PopoverContent align="start" className="thin-scroll max-h-[var(--radix-popover-content-available-height)] w-auto max-w-[calc(100vw-1.5rem)] overflow-y-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <ul aria-label="Ranges" className="flex gap-1.5 overflow-x-auto border-b border-line p-3 sm:w-44 sm:shrink-0 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-r">
            {presets.map((p) => (
              <li key={p.key} className="shrink-0">
                <button type="button" onClick={() => pick({ start: p.start, end: p.end })} className={cn(itemButton, "text-ink")}>{p.label}</button>
              </li>
            ))}
            <li className="shrink-0">
              <button type="button" aria-pressed={custom} onClick={() => setCustom(true)} className={cn(itemButton, custom ? "bg-primary-500/15 text-ink" : "text-ink")}>Custom range</button>
            </li>
            <li className="shrink-0">
              <button type="button" onClick={() => pick({ start: null, end: null })} className={cn(itemButton, "text-ink-soft hover:text-ink")}>Any time</button>
            </li>
          </ul>
          {custom && (
            <div className="p-3">
              <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
                <MonthPick title="From" selected={from} range={{ from, to }} onPick={pickFrom} />
                <MonthPick title="To" selected={to} range={{ from, to }} onPick={pickTo} />
              </div>
              <div className="sticky bottom-0 -mx-3 -mb-3 mt-3 flex items-center justify-between gap-3 border-t border-line bg-card-solid p-3">
                <p className="px-1 text-xs text-ink-soft">{from && !to ? "Now press the last day in To." : to && !from ? "Now press the first day in From." : from && to ? `${day(from).toFormat("d LLL yyyy")} – ${day(to).toFormat("d LLL yyyy")}` : "Press the first day in From and the last day in To."}</p>
                <button type="button" disabled={!from || !to} onClick={apply} className="press shrink-0 cursor-pointer rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">Apply</button>
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
