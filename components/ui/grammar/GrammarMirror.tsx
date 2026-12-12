"use client";

// components/ui/grammar/GrammarMirror.tsx
// THE WAVY UNDERLINES behind a text box. A copy of the text, in the same type and the same width, sits exactly under the (transparent) box with invisible letters; only the wrong words carry a wavy underline (red for spelling, blue for grammar), so they appear under the person's own words. The copy follows the box's scrolling.
import * as React from "react";
import { cn } from "dsp-shared/cn";
import { segments, type GrammarIssue } from "@/lib/grammar";

export function GrammarMirror({ text, issues, scrollTop, className }: { text: string; issues: readonly GrammarIssue[]; scrollTop: number; className?: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [scrollbar-gutter:stable]">
      <div style={{ transform: `translateY(${-scrollTop}px)` }} className={cn("w-full whitespace-pre-wrap break-words text-base text-transparent", className)}>
        {segments(text, issues).map((p, i) =>
          p.issue ? (
            <span key={i} data-grammar-mark={p.issue.kind} className={cn("underline decoration-wavy decoration-[0.125rem] underline-offset-[0.2em]", p.issue.kind === "spelling" ? "decoration-red-500" : "decoration-sky-500")}>{p.text}</span>
          ) : (
            <React.Fragment key={i}>{p.text}</React.Fragment>
          )
        )}
        {"​"}
      </div>
    </div>
  );
}
