"use client";

// components/ui/grammar/GrammarBar.tsx
// THE LINE UNDER A TEXT BOX that tells about the underlines: with the caret on an underlined word it says what is wrong and offers the suggestions (one press applies one) and "Ignore"; elsewhere it counts the suggestions.
import { SpellCheck } from "lucide-react";
import { cn } from "dsp-shared/cn";
import type { GrammarIssue } from "@/lib/grammar";

export function GrammarBar({ total, at, onApply, onIgnore }: { total: number; at: GrammarIssue | undefined; onApply: (issue: GrammarIssue, value: string) => void; onIgnore: (issue: GrammarIssue) => void }) {
  if (total === 0) return null;
  return (
    <div role="status" className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
      <SpellCheck className={cn("size-3.5 shrink-0", at ? (at.kind === "spelling" ? "text-red-500" : "text-sky-500") : "text-ink-soft")} aria-hidden />
      {at ? (
        <>
          <span className="font-semibold text-ink">{at.message}</span>
          {at.replacements.map((r) => (
            <button key={r} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onApply(at, r)} className="press cursor-pointer rounded-lg border border-primary-500/40 bg-primary-500/10 px-2 py-0.5 font-semibold text-primary-800 transition hover:bg-primary-500/20 dark:text-primary-200">{r}</button>
          ))}
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onIgnore(at)} className="cursor-pointer px-1 font-semibold underline hover:text-ink">Ignore</button>
        </>
      ) : (
        <span>{total} {total === 1 ? "suggestion" : "suggestions"}. Click an underlined word to see it.</span>
      )}
    </div>
  );
}
