// components/incident/incidentTone.ts
//
// THE COLOUR OF A STATUS AND OF A PRIORITY, in one place (tested by lib/incident-tone.test.ts). Before, the home page's recent-activity card and each list kept their own copy of this table; every page that shows an incident now asks here.

import type { BadgeTone } from "@/components/ui";

/** New is blue, Processed the brand colour, Resolved green, Closed grey; anything else (the pending-with-a-team states) is amber. */
export function statusTone(status: string): BadgeTone {
  switch (status) {
    case "New": return "info";
    case "Processed": return "primary";
    case "Resolved": return "success";
    case "Closed": return "neutral";
    default: return "warning";
  }
}

export type PriorityLevel = "high" | "medium" | "low";

export function priorityLevel(priority: string): PriorityLevel {
  const p = priority.trim().toLowerCase();
  return p === "high" ? "high" : p === "medium" ? "medium" : "low";
}

/** The classes of a priority: `text` for the word, `dot` for the small round mark (both light and dark), `edge` for the coloured bar down the left edge of a table row (put it on the row; it draws on the row's first cell), `cardEdge` the same on a card. */
export const PRIORITY_STYLE: Record<PriorityLevel, { text: string; dot: string; edge: string; cardEdge: string }> = {
  high: { text: "text-red-700 dark:text-red-300", dot: "bg-red-500 shadow-[0_0_0_0.2rem_rgb(239_68_68/0.2)]", edge: "[&>td:first-child]:shadow-[inset_0.25rem_0_0_0_var(--color-red-500)]", cardEdge: "border-l-[0.25rem]! border-l-red-500!" },
  medium: { text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-500 shadow-[0_0_0_0.2rem_rgb(245_158_11/0.2)]", edge: "[&>td:first-child]:shadow-[inset_0.25rem_0_0_0_var(--color-amber-500)]", cardEdge: "border-l-[0.25rem]! border-l-amber-500!" },
  low: { text: "text-sky-700 dark:text-sky-300", dot: "bg-sky-500 shadow-[0_0_0_0.2rem_rgb(14_165_233/0.2)]", edge: "[&>td:first-child]:shadow-[inset_0.25rem_0_0_0_var(--color-sky-400)]", cardEdge: "border-l-[0.25rem]! border-l-sky-400!" },
};
