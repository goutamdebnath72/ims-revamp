"use client";

// components/ui/DateRangePicker.tsx
// ONE CONTROL FOR A PERIOD (instead of a start box and an end box): a button that says the period in words and opens a list of usual ranges, "Custom range" and "Any time".
// "Custom range" shows the ONE shared calendar of the three apps (dsp-shared DateCalendar, the one from the video I was given, my request 2026-12-28) with two boxes above it, From and To: press the first day (the calendar then turns to To), press the last day, then Apply. Any two months, years apart if need be, are reached with the calendar's own arrows and month chooser. A quick range sets it at once; "Any time" clears it. Dates are Indian-time days (Luxon), as in the rest of the app.
// Written with no IMS import except the kit, so that it can move to dsp-shared the day a second app needs it.
import * as React from "react";
import { CalendarRange, X } from "lucide-react";
import DateCalendar from "dsp-shared/DateCalendar";
import { DateTime } from "luxon";
import { cn } from "dsp-shared/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

export interface PeriodValue { start: DateTime | null; end: DateTime | null }
export interface PeriodPreset { key: string; label: string; start: DateTime; end: DateTime }

const ZONE = "Asia/Kolkata";
const sameDay = (a: DateTime | null, b: DateTime) => Boolean(a) && a!.hasSame(b, "day");
const iso = (d: DateTime | null | undefined) => (d && d.isValid ? d.setZone(ZONE).toISODate() ?? "" : "");
const atDay = (ymd: string) => DateTime.fromISO(ymd, { zone: ZONE }).startOf("day");
const words = (ymd: string) => atDay(ymd).toFormat("d LLL yyyy");

const itemButton = "w-full cursor-pointer whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm font-semibold transition hover:bg-primary-500/12 focus-visible:outline-2 focus-visible:outline-primary-500";

export function DateRangePicker({ label, value, onChange, presets, text, className }: { label: string; value: PeriodValue; onChange: (value: PeriodValue) => void; presets: PeriodPreset[]; /** the period in words, for the button */ text: string; className?: string }) {
  const [open, setOpen] = React.useState(false);
  const [custom, setCustom] = React.useState(false);
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [turn, setTurn] = React.useState<"from" | "to">("from");
  const hasValue = Boolean(value.start || value.end);
  const isPreset = presets.some((p) => sameDay(value.start, p.start) && sameDay(value.end, p.end));

  // opening: a range that is none of the quick ones opens straight on the two calendars, showing it
  const show = (o: boolean) => {
    setOpen(o);
    if (!o) return;
    setCustom(hasValue && !isPreset);
    setFrom(iso(value.start));
    setTo(iso(value.end ?? value.start));
    setTurn("from");
  };
  const pick = (v: PeriodValue) => { onChange(v); setOpen(false); };
  // a first day later than the last (or the other way round) empties the other end, so the two never cross; after the first day the calendar turns to the last day
  const pickFrom = (d: string) => { setFrom(d); if (to && to < d) setTo(""); setTurn("to"); };
  const pickTo = (d: string) => { setTo(d); if (from && from > d) setFrom(""); };
  const apply = () => { if (from && to) pick({ start: atDay(from), end: atDay(to) }); };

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
          <button type="button" aria-label="Any time" onClick={() => pick({ start: null, end: null })} className="dsp-tap absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-ink-soft transition hover:bg-primary-500/15 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500">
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
              <div role="group" aria-label="Which end of the range" className="mb-3 grid grid-cols-2 gap-2">
                {([["from", "From", from], ["to", "To", to]] as const).map(([k, title, ymd]) => (
                  <button key={k} type="button" aria-pressed={turn === k} onClick={() => setTurn(k)} className={cn("cursor-pointer rounded-xl border px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-primary-500", turn === k ? "border-primary-500/60 bg-primary-500/15" : "border-line hover:bg-primary-500/10")}>
                    <span className="block text-[0.6875rem] font-bold uppercase tracking-wide text-ink-soft">{title}</span>
                    <span className={cn("block text-sm font-semibold", ymd ? "text-ink" : "text-ink-soft")}>{ymd ? words(ymd) : "Not chosen"}</span>
                  </button>
                ))}
              </div>
              <div className="flex justify-center">
                <DateCalendar key={turn} value={turn === "from" ? from : to} defaultView="month" onPick={turn === "from" ? pickFrom : pickTo} label={turn === "from" ? "First day of the range" : "Last day of the range"} />
              </div>
              <div className="sticky bottom-0 -mx-3 -mb-3 mt-3 flex items-center justify-between gap-3 border-t border-line bg-card-solid p-3">
                <p className="px-1 text-xs text-ink-soft">{from && !to ? "Now press the last day." : to && !from ? "Now press the first day." : from && to ? `${words(from)} – ${words(to)}` : "Press the first day, then the last day."}</p>
                <button type="button" disabled={!from || !to} onClick={apply} className="press shrink-0 cursor-pointer rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500">Apply</button>
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
