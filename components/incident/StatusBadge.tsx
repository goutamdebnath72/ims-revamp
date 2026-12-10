// components/incident/StatusBadge.tsx
// The status of an incident as the kit's badge, in the colour incidentTone says. One look for every list and card.
import * as React from "react";
import { Badge } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { statusTone } from "./incidentTone";

/** `wrap`: for a narrow table column, the words may fall on two lines (a pill that would spill over its neighbour is worse than a two-line one). */
export function StatusBadge({ status, wrap, className }: { status: string; wrap?: boolean; className?: string }) {
  return <Badge tone={statusTone(status)} className={cn(wrap ? "max-w-full whitespace-normal rounded-xl text-center leading-tight" : "whitespace-nowrap", className)}>{status}</Badge>;
}
