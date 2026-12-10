// components/incident/PriorityMark.tsx
// The priority of an incident as a coloured dot and the word. One look for every list and card.
import * as React from "react";
import { cn } from "dsp-shared/cn";
import { PRIORITY_STYLE, priorityLevel } from "./incidentTone";

export function PriorityMark({ priority, className }: { priority: string; className?: string }) {
  const style = PRIORITY_STYLE[priorityLevel(priority)];
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm font-bold", style.text, className)}>
      <span aria-hidden className={cn("size-2 rounded-full", style.dot)} />
      {priority || "—"}
    </span>
  );
}
