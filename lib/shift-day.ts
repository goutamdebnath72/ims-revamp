// lib/shift-day.ts   (the ONE place that knows the plant's shifts and its "shift day")
//
// Shifts in India time: A 6:00-13:59, B 14:00-21:59, C 22:00-5:59.
// The night shift C is ONE shift that runs over midnight, so its time after midnight belongs to the date it STARTED on: 1:30 AM on 18 December is still the shift day 17 December.
// That shift day is kept in its own field (shift_date) for the dashboard's shift filter. The incident NUMBER is not the shift day: it is the real date and time of raising ("yyyyMMddHHmmss" in India time),
// so 1:30 AM on 18 December is 20261218013000 and the numbers sort in the order the incidents came, even as plain text (changed 18 Dec 2026; numbers given before keep their shift-day date).
// Lists are sorted by the real moment (reported_on), never by the number; both agree now.

import { DateTime } from "luxon";
import { IST } from "dsp-shared/dates";

export type Shift = "A" | "B" | "C";

/** The hour (India time) at which a shift day begins: before it, the time belongs to the day before. */
export const SHIFT_DAY_STARTS_AT = 6;

export function shiftOfHour(hour: number): Shift {
  if (hour >= 6 && hour < 14) return "A";
  if (hour >= 14 && hour < 22) return "B";
  return "C";
}

/** The shift day of a moment, as an India-time DateTime that keeps the REAL clock time and steps the date back one day before 6:00 AM. */
export function shiftDayOf(moment: DateTime): DateTime {
  const t = moment.setZone(IST);
  return t.hour < SHIFT_DAY_STARTS_AT ? t.minus({ days: 1 }) : t;
}

export interface ShiftStamps {
  /** The incident number's date and time part: the real date and clock time in India, "yyyyMMddHHmmss". */
  idTimestamp: string;
  /** The real moment of reporting (what every list sorts by and every "reported on" shows). */
  reportedOnObject: Date;
  /** The shift day with the real clock time: a date range with a shift chosen is counted on this (see shiftDateWhere). */
  shiftDateObject: Date;
}

export function shiftStamps(now: DateTime = DateTime.now()): ShiftStamps {
  const real = now.setZone(IST);
  const day = shiftDayOf(real);
  return { idTimestamp: real.toFormat("yyyyMMddHHmmss"), reportedOnObject: real.toJSDate(), shiftDateObject: day.toJSDate() };
}

/**
 * Which column a date range is counted on. With NO shift chosen the range is the calendar day (the real reported time), as the date pickers say.
 * With a shift chosen the range is counted on the SHIFT DAY, so "17 Dec, shift C" is the whole night that began on the 17th (10 PM of the 17th to 5:59 AM of the 18th)
 * and not the broken pieces "12 AM-5:59 AM and 10 PM-11:59 PM of the 17th". For the shifts A and B the two ways give the same incidents.
 */
export function rangeColumn(shift: string | undefined, ignoreValue: string): "incident.shiftDate" | "incident.reportedOn" {
  return !shift || shift.toLowerCase() === ignoreValue.toLowerCase() ? "incident.reportedOn" : "incident.shiftDate";
}
