"use client";

// components/ui/grammar/useGrammar.ts
// THE GRAMMAR AND SPELLING ISSUES OF ONE TEXT BOX (lib/grammar.ts says what they are). The text is sent to /api/grammar a moment after the person stops typing; until the answer comes, the underlines already shown move with the typing (shiftIssues) so they do not jump or vanish.
// The first answer says whether the server is set up at all. When it is not (or is down), `active` stays false and the box falls back to the browser's own spell check; the other boxes do not ask again for a while.
import * as React from "react";
import { MAX_CHECK_CHARS, shiftIssues, type GrammarIssue } from "@/lib/grammar";

const PAUSE_MS = 700;
const RETRY_AFTER_DOWN_MS = 60_000;

// shared by every box on the page: one answer to "is the server there?"
let state: "unknown" | "on" | "off" = "unknown";
let downUntil = 0;

export function useGrammar(text: string, enabled: boolean) {
  const [issues, setIssues] = React.useState<GrammarIssue[]>([]);
  const [active, setActive] = React.useState(state === "on");
  const checked = React.useRef("");

  // keep the underlines in place while typing
  React.useEffect(() => {
    setIssues((cur) => (cur.length ? shiftIssues(cur, checked.current, text) : cur));
    checked.current = text;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  React.useEffect(() => {
    if (!enabled || state === "off" || Date.now() < downUntil) return;
    if (text.trim().length < 3 || text.length > MAX_CHECK_CHARS) { setIssues([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const reply = await fetch("/api/grammar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal: controller.signal });
        if (!reply.ok) return;
        const data = (await reply.json()) as { enabled?: boolean; unavailable?: boolean; issues?: GrammarIssue[] };
        if (data.enabled === false) { state = "off"; setActive(false); setIssues([]); return; }
        if (data.unavailable) { downUntil = Date.now() + RETRY_AFTER_DOWN_MS; setActive(false); setIssues([]); return; }
        state = "on";
        setActive(true);
        setIssues(data.issues ?? []);
      } catch { /* aborted, or offline: nothing to show */ }
    }, PAUSE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text, enabled]);

  return { issues, active };
}
