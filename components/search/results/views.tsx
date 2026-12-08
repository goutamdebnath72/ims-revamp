// components/search/results/views.tsx
// THE LIST OF WAYS TO DRAW THE RESULTS: one entry per view (its name, its icon, the component that draws it). The page and the switch read only this list, so a view is added by writing its component and adding one line here (and its key in lib/results-view.ts), and removed by deleting those. Every view gets the same thing: the rows of the page.
import type * as React from "react";
import { History, Table2, type LucideIcon } from "lucide-react";
import type { IncidentDTO } from "@/lib/types";
import type { ResultViewKey } from "@/lib/results-view";
import { TableView } from "./TableView";
import { TimelineView } from "./TimelineView";

export interface ResultView { label: string; icon: LucideIcon; Component: React.ComponentType<{ rows: IncidentDTO[] }> }

export const RESULT_VIEWS: Record<ResultViewKey, ResultView> = {
  table: { label: "Table", icon: Table2, Component: TableView },
  timeline: { label: "Timeline", icon: History, Component: TimelineView },
};
