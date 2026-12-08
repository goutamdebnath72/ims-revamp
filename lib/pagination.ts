// lib/pagination.ts
//
// THE ARITHMETIC OF A PAGED LIST, with nothing of any screen in it (so it is tested by lib/pagination.test.ts, and any list of any app can use it).
//   rangeOf     "Showing 11-20 of 37": the first and last row number on this page, and a flag for the empty list (the old page printed "Showing 1-0 of 0" and "Page 1 of 0": small issue #1 of the plan)
//   pageWindow  the page numbers a pager shows: always the first, the last and the neighbours of the current one, with a gap marker where numbers are left out
//   pageSizeChoices  the sizes the "per page" control offers; a size that arrives in the address and is not one of the usual ones is kept in the list, so the control never shows a size it cannot select

export type PageSlot = number | "gap";

export interface PageRange {
  /** True when there is nothing to show (no rows at all). */
  empty: boolean;
  /** Row number of the first row on this page (1-based); 0 when empty. */
  from: number;
  /** Row number of the last row on this page; 0 when empty. */
  to: number;
  total: number;
}

/** Which rows a page shows: `shown` is how many rows this page actually holds, `total` how many there are in all. */
export function rangeOf(page: number, pageSize: number, shown: number, total: number): PageRange {
  if (total <= 0 || shown <= 0 || pageSize <= 0) return { empty: true, from: 0, to: 0, total: Math.max(0, total) };
  const from = (Math.max(1, page) - 1) * pageSize + 1;
  return { empty: false, from, to: from + shown - 1, total };
}

/** The page numbers to show, at most `max` slots (odd, at least 5): 1 … 4 5 6 … 20. */
export function pageWindow(current: number, totalPages: number, max = 7): PageSlot[] {
  const pages = Math.max(0, Math.floor(totalPages));
  if (pages === 0) return [];
  const slots = Math.max(5, max % 2 === 0 ? max + 1 : max);
  const now = Math.min(Math.max(1, Math.floor(current)), pages);
  if (pages <= slots) return Array.from({ length: pages }, (_, i) => i + 1);
  // the slots are: first, [gap], the middle numbers, [gap], last; so the middle holds slots - 4 numbers
  const side = Math.floor((slots - 5) / 2);
  let start = now - side;
  let end = now + side;
  // near an end the window leans on that end (no gap there), so the number of slots stays the same
  if (now <= slots - 3) { start = 2; end = slots - 2; }
  else if (now >= pages - (slots - 4)) { end = pages - 1; start = pages - (slots - 3); }
  const out: PageSlot[] = [1];
  if (start > 2) out.push("gap");
  for (let p = start; p <= end; p++) out.push(p);
  if (end < pages - 1) out.push("gap");
  out.push(pages);
  return out;
}

/** The sizes of the "per page" control: the usual ones, plus the current size when it is none of them, in order. */
export function pageSizeChoices(current: number, usual: readonly number[] = [10, 20, 30, 50]): number[] {
  const all = new Set<number>(usual);
  if (Number.isFinite(current) && current > 0) all.add(Math.floor(current));
  return [...all].sort((a, b) => a - b);
}
