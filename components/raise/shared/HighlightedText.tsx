// components/raise/shared/HighlightedText.tsx
//
// A SENTENCE WITH ONE WORD MADE TO STAND OUT (the owner, 2026-12-13: "make the ID a little standout"): the given words are shown in a small, bold, monospaced chip, so a user ID cannot be missed or mistyped. Everything else in the sentence stays as it is. Used for steps of advice that name an ID (SRM mail ID).
// Not for a name or a phone number to ring: that is the big ContactCard.

import * as React from "react";

export function IdChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="mx-0.5 inline-block select-all rounded-md border border-sky-500/50 bg-sky-500/15 px-1.5 py-px font-mono text-[0.9375rem] font-extrabold leading-snug tracking-wide text-sky-800 dark:border-sky-400/50 dark:text-sky-200">
      {children}
    </span>
  );
}

/** `text` with every occurrence of `highlight` (exact letters) shown as an IdChip. With no `highlight`, the text is shown as it is. */
export function HighlightedText({ text, highlight }: { text: string; highlight?: string }) {
  if (!highlight || !text.includes(highlight)) return <>{text}</>;
  const parts = text.split(highlight);
  return (
    <>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {part}
          {i < parts.length - 1 && <IdChip>{highlight}</IdChip>}
        </React.Fragment>
      ))}
    </>
  );
}
