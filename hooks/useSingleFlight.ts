"use client";

// hooks/useSingleFlight.ts
//
// RUNS A JOB ONCE AT A TIME. While a job is running, asking for it again does nothing, and that is decided on the spot (a ref, not a render), so two fast clicks, or a click and the Enter key, can never both get through before the screen has caught up.
// `busy` is for the screen: use it to disable the button and show "Submitting...". When the job ends, successfully or not, the next one is allowed.
import * as React from "react";

export function useSingleFlight(): { busy: boolean; run: <T>(job: () => Promise<T>) => Promise<T | undefined> } {
  const flying = React.useRef(false);
  const [busy, setBusy] = React.useState(false);
  const run = React.useCallback(async <T,>(job: () => Promise<T>): Promise<T | undefined> => {
    if (flying.current) return undefined;
    flying.current = true;
    setBusy(true);
    try {
      return await job();
    } finally {
      flying.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, run };
}
