"use client";

// hooks/useBack.ts
// What the back button does: back to the page of the app the person came from, or to `fallback` when there is none (lib/back-nav.ts has the rule, read from the browser's own history).
// Going back must never leave the person stuck: when the browser does not move within a moment (nothing to go back to, or the same address), the fallback page is opened instead and the loading mark is taken off.
import * as React from "react";
import { useRouter } from "next/navigation";
import { backTarget } from "@/lib/back-nav";
import { useLoading } from "@/context/LoadingContext";

/** How long the browser may take to change the address after "back" before it is taken as "did not move". The address changes at once (the page's content may take longer), so this is short. */
export const BACK_MOVE_MS = 900;

export default function useBack(fallback: string): () => void {
  const router = useRouter();
  const { setIsLoading } = useLoading();
  const timer = React.useRef<number | null>(null);
  React.useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);

  return React.useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    const target = backTarget(fallback);
    setIsLoading(true);
    if (target !== "history") { router.push(target); return; }
    const from = window.location.href;
    router.back();
    timer.current = window.setTimeout(() => {
      timer.current = null;
      if (window.location.href !== from) return; // it moved: the layout takes the loading mark off when the new page shows
      setIsLoading(false);
      router.push(fallback);
    }, BACK_MOVE_MS);
  }, [router, setIsLoading, fallback]);
}
