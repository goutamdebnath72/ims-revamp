// lib/results-view.ts
//
// THE WAYS THE SEARCH RESULTS CAN BE DRAWN, and the rules each needs (pure, tested by lib/results-view.test.ts).
//   RESULT_VIEW_KEYS / DEFAULT_RESULT_VIEW / parseResultView   which views exist, which one is shown when the person has chosen none, and a safe reading of a stored choice (a view that has been removed since falls back to the default instead of breaking the page)
//   groupByDay                                                 the timeline's day groups ("Today", "Yesterday", "Mon, 7 Dec 2026")
// To go back to the table for everybody: set DEFAULT_RESULT_VIEW to "table" (it is) and delete a person's stored choice by pressing "Table"; to remove a view, delete its key here and its entry in components/search/results/views.tsx.
import { DateTime } from "luxon";
import { SEARCH_ZONE } from "@/lib/search-rules";

export const RESULT_VIEW_KEYS = ["table", "timeline"] as const;
export type ResultViewKey = (typeof RESULT_VIEW_KEYS)[number];
export const DEFAULT_RESULT_VIEW: ResultViewKey = "table";

export function parseResultView(raw: unknown): ResultViewKey {
  return (RESULT_VIEW_KEYS as readonly string[]).includes(String(raw)) ? (raw as ResultViewKey) : DEFAULT_RESULT_VIEW;
}

export interface DayGroup<T> {
  /** yyyy-MM-dd in Indian time. */
  key: string;
  /** "Today", "Yesterday", or the weekday and date. */
  label: string;
  /** The date: "Tue, 8 Dec 2026" under Today and Yesterday, "3 Dec 2026" under a weekday name (which already says the weekday). */
  date: string;
  items: T[];
}

const at = (value: string | Date) => (value instanceof Date ? DateTime.fromJSDate(value) : DateTime.fromISO(String(value))).setZone(SEARCH_ZONE);

/** Rows in the order given, gathered into one group per Indian-time day (rows of one day that are not next to each other make two groups: the order of the list is never changed). */
export function groupByDay<T extends { reportedOn: string | Date }>(rows: readonly T[], now: DateTime = DateTime.now().setZone(SEARCH_ZONE)): DayGroup<T>[] {
  const today = now.setZone(SEARCH_ZONE).startOf("day");
  const out: DayGroup<T>[] = [];
  for (const row of rows) {
    const d = at(row.reportedOn);
    const key = d.isValid ? d.toFormat("yyyy-MM-dd") : "unknown";
    const last = out[out.length - 1];
    if (last && last.key === key) { last.items.push(row); continue; }
    const diff = d.isValid ? Math.round(today.diff(d.startOf("day"), "days").days) : NaN;
    out.push({ key, label: !d.isValid ? "Date unknown" : diff === 0 ? "Today" : diff === 1 ? "Yesterday" : d.toFormat("EEEE"), date: !d.isValid ? "" : diff <= 1 && diff >= 0 ? d.toFormat("ccc, d LLL yyyy") : d.toFormat("d LLL yyyy"), items: [row] });
  }
  return out;
}
