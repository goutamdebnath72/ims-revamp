"use client";

// components/incident/action/useRemarkCheck.ts
// THE LIVE AI CHECK OF ONE REMARK (what and why: lib/remark-review.ts). A moment after the person stops typing, and only once the plain rules are satisfied (`ready`), the remark goes to /api/remark-check. The answer is:
//   "idle"      nothing to check yet (the plain rules are not met),
//   "checking"  waiting for the answer (the button waits too),
//   "clear"     specific enough,
//   "vague"     not specific enough: `message` says why and what to add (the button stays off),
//   "off"       the review is not set up or not reachable: the plain rules alone decide (the button is not held).
// One answer for the whole page to "is the review there at all?" so the boxes do not keep asking when it is off.
import * as React from "react";
import type { RemarkKind } from "@/lib/remark-review";

const PAUSE_MS = 1000;
let off = false;

export type RemarkState = "idle" | "checking" | "clear" | "vague" | "off";

export function useRemarkCheck(kind: RemarkKind, text: string, ready: boolean, incidentType?: string | null): { state: RemarkState; message: string; /** true while the button must wait */ holds: boolean } {
  const [result, setResult] = React.useState<{ for: string; state: "clear" | "vague" | "off"; message: string } | null>(null);
  const key = `${kind}␟${text.trim()}`;

  React.useEffect(() => {
    if (!ready || off) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const reply = await fetch("/api/remark-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, text: text.trim(), incidentType }), signal: controller.signal });
        if (!reply.ok) { setResult({ for: key, state: "off", message: "" }); return; }
        const data = (await reply.json()) as { enabled?: boolean; clear?: boolean; message?: string };
        if (data.enabled === false) { off = true; setResult({ for: key, state: "off", message: "" }); return; }
        setResult({ for: key, state: data.clear ? "clear" : "vague", message: data.message ?? "" });
      } catch { /* aborted by the next keystroke */ }
    }, PAUSE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, incidentType]);

  if (!ready) return { state: "idle", message: "", holds: false };
  if (off) return { state: "off", message: "", holds: false };
  if (!result || result.for !== key) return { state: "checking", message: "", holds: true };
  return { state: result.state, message: result.message, holds: result.state === "vague" };
}
