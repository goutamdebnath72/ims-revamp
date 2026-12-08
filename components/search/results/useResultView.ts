"use client";

// components/search/results/useResultView.ts
// The view the person chose, remembered in this browser (localStorage, key below). Until it is read, and when there is nothing stored or what is stored is no longer a view, the default is used (lib/results-view.ts).
import * as React from "react";
import { DEFAULT_RESULT_VIEW, parseResultView, type ResultViewKey } from "@/lib/results-view";

const KEY = "ims.results-view";

export function useResultView(): [ResultViewKey, (view: ResultViewKey) => void] {
  const [view, setView] = React.useState<ResultViewKey>(DEFAULT_RESULT_VIEW);
  React.useEffect(() => {
    try { setView(parseResultView(localStorage.getItem(KEY))); } catch { /* storage blocked: the default stays */ }
  }, []);
  const choose = React.useCallback((next: ResultViewKey) => {
    setView(next);
    try { localStorage.setItem(KEY, next); } catch { /* the choice just is not remembered */ }
  }, []);
  return [view, choose];
}
