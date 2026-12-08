// lib/priority-filter.ts
//
// THE PRIORITY FILTER AS A SET: the search form lets a person light several priorities at once (High and Low, say). The set travels as one text in the address and in the criteria ("high,low"; "any" when none is lit), so nothing that carries a criterion had to change its shape. The browser (the chips, the list of chosen filters) and the server (the query) both read it through these functions, so they can never disagree. No screen, no database in here.

const KNOWN = ["low", "medium", "high"] as const;

/** The priorities named in a criterion, lower case, without repeats, in the order low, medium, high; anything unknown ("any", "", "urgent") is dropped. */
export function parsePriorities(value: string | null | undefined): string[] {
  const named = new Set(String(value ?? "").split(",").map((p) => p.trim().toLowerCase()));
  return KNOWN.filter((p) => named.has(p));
}

/** The criterion for a set of priorities: "any" when empty. */
export function joinPriorities(list: readonly string[]): string {
  return parsePriorities(list.join(",")).join(",") || "any";
}

/** One press on a chip: lit becomes off, off becomes lit; the others stay as they are. */
export function togglePriority(value: string | null | undefined, priority: string): string {
  const now = parsePriorities(value);
  const p = priority.trim().toLowerCase();
  return joinPriorities(now.includes(p) ? now.filter((x) => x !== p) : [...now, p]);
}

/** Does an incident's priority pass the criterion? An empty set passes everything. */
export function priorityPasses(value: string | null | undefined, incidentPriority: string | null | undefined): boolean {
  const set = parsePriorities(value);
  return set.length === 0 || set.includes(String(incidentPriority ?? "").trim().toLowerCase());
}
