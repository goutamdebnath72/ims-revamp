"use client";

// components/raise/FollowUpNote.tsx
// THE THIN, LONG BOX of the success screen (what it says and why: lib/follow-up-note.ts). Two messages side by side where the box is wide, one under the other where it is narrow (a container query, so it follows the box, not the screen).
// In the light theme the box is a SOLID warm cream, not a see-through tint: a tint lets the blue page behind it wash the colour out (my request, 2027-01-02). The dark theme keeps its tint, which is right on the dark page.
// It has NO timer. On the success screen it stays until the person closes it with the cross at its top right (`onClose`); on the form, above the Submit button, there is no cross (`onClose` left out) because it must be read before submitting.
import * as React from "react";
import { BellRing, ClipboardCheck, X } from "lucide-react";
import { FOLLOW_UP_HEADING, FOLLOW_UP_MESSAGES } from "@/lib/follow-up-note";

const ICONS = [BellRing, ClipboardCheck];

export function FollowUpNote({ onClose }: { onClose?: () => void }) {
  return (
    <aside role="note" aria-label="After you raise an incident" className={`@container relative rounded-2xl border border-amber-400/70 bg-amber-50 py-3 pl-4 text-ink shadow-[0_0.75rem_2rem_-1.25rem_rgb(245_158_11/0.6)] dark:border-amber-400/30 dark:bg-amber-400/10 ${onClose ? "pr-12" : "pr-4"}`}>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close this reminder"
          className="dsp-tap press absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full text-ink-soft transition hover:bg-amber-500/20 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
      <p className="m-0 mb-2 text-[0.9375rem] font-extrabold tracking-[-0.01em] text-amber-800 dark:text-amber-200">{FOLLOW_UP_HEADING}</p>
      <ul className="m-0 grid list-none gap-x-8 gap-y-2.5 p-0 @2xl:grid-cols-2">
        {FOLLOW_UP_MESSAGES.map((m, i) => {
          const Icon = ICONS[i];
          return (
            <li key={m.title} className="flex items-start gap-3">
              <span aria-hidden className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-amber-200/70 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                <Icon className="size-4" />
              </span>
              <p className="text-[0.875rem] leading-snug text-ink-soft">
                <strong className="font-bold text-ink">{m.title}.</strong> {m.text}
              </p>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
