"use client";

// hooks/useBack.ts
// What the back button does: back to the page of the app the person came from, or to `fallback` when there is none (lib/back-nav.ts has the rule).
import * as React from "react";
import { useRouter } from "next/navigation";
import { backTarget } from "@/lib/back-nav";
import { useLoading } from "@/context/LoadingContext";

export default function useBack(fallback: string): () => void {
  const router = useRouter();
  const { setIsLoading } = useLoading();
  return React.useCallback(() => {
    setIsLoading(true);
    const target = backTarget(fallback);
    if (target === "history") router.back();
    else router.push(target);
  }, [router, setIsLoading, fallback]);
}
