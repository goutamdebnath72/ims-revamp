"use client";

// components/search/IncidentResults.tsx
// THE RESULTS OF A SEARCH, drawn in the chosen view. This file only picks: each way of drawing lives in components/search/results/ (the list of them is views.tsx), so changing or removing one never touches the others.
import * as React from "react";
import type { IncidentDTO } from "@/lib/types";
import type { ResultViewKey } from "@/lib/results-view";
import { RESULT_VIEWS } from "./results/views";

export function IncidentResults({ rows, view }: { rows: IncidentDTO[]; view: ResultViewKey }) {
  const { Component } = RESULT_VIEWS[view] ?? RESULT_VIEWS.table;
  return <Component rows={rows} />;
}
