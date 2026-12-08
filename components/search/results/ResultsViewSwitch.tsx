"use client";

// components/search/results/ResultsViewSwitch.tsx
// The switch above the results: one button per view in the list (views.tsx), icon and name (the name drops out on a phone, the icon stays and the screen reader still hears it).
import * as React from "react";
import { SegmentedControl } from "@/components/ui";
import { RESULT_VIEW_KEYS, type ResultViewKey } from "@/lib/results-view";
import { RESULT_VIEWS } from "./views";

export function ResultsViewSwitch({ value, onChange, disabled }: { value: ResultViewKey; onChange: (v: ResultViewKey) => void; disabled?: boolean }) {
  return (
    <SegmentedControl
      label="Show results as"
      value={value}
      onChange={onChange}
      disabled={disabled}
      options={RESULT_VIEW_KEYS.map((k) => {
        const { label, icon: Icon } = RESULT_VIEWS[k];
        return { value: k, label: <span className="inline-flex items-center gap-1.5"><Icon className="size-4" aria-hidden /><span className="max-sm:sr-only">{label}</span></span> };
      })}
    />
  );
}
