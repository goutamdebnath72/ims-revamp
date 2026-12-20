"use client";

// components/raise/shared/StepTitle.tsx
//
// THE HEADING OF ONE STEP OF A SELF-CHECK, the same in every check (Network, CCTV, SAP GUI, Biometric, "What do you need?", SAP password): a number badge and the question or instruction.
// My rule, 2026-12-20: the step the person is following is vivid (bright badge, coloured words); the steps already followed look normal and quiet. Which step that is, nobody has to say: every StepTitle tells this file when it appears and when it goes away, and the LAST one on the page is the active one (lib/step-flow.ts).
// So a new step needs nothing but <StepTitle number={n}>…</StepTitle>.

import * as React from "react";
import { cn } from "dsp-shared/cn";
import { activeStepIds, type StepEntry } from "@/lib/step-flow";

// ---------- the list of steps on the page (one for the whole page: only one check is open at a time) ----------

interface Registered extends StepEntry {
  el: HTMLElement;
}

const registered = new Map<string, Registered>();
const listeners = new Set<() => void>();
const NONE: ReadonlySet<string> = new Set();
let active: ReadonlySet<string> = NONE;
let queued = false;

function recompute() {
  queued = false;
  const inPageOrder = [...registered.values()].sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const next = activeStepIds(inPageOrder);
  const same = next.size === active.size && [...next].every((id) => active.has(id));
  if (same) return;
  active = next;
  listeners.forEach((l) => l());
}

/** Steps that appear in one commit register one by one; I work the answer out once, after them all. */
function changed() {
  if (queued) return;
  queued = true;
  queueMicrotask(recompute);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function useActiveSteps(): ReadonlySet<string> {
  return React.useSyncExternalStore(subscribe, () => active, () => NONE);
}

// ---------- the heading ----------

export interface StepTitleProps {
  /** What the badge shows: 3, a letter ("B") or a short word ("SAP 2", "OTP 1"); a long one widens the badge into a pill. */
  number: React.ReactNode;
  children: React.ReactNode;
  /** Steps shown together and done together share a group and are active together (Biometric's Step B, C and D). */
  group?: string;
  /** The heading tag: a plain line of a question is a `p`, the title of a card is an `h3`. */
  as?: "p" | "h3";
  /** "md" is the size of a question; "lg" is the title of a card (SAP GUI). */
  size?: "md" | "lg";
  className?: string;
}

/** A note under a heading lines up with the heading words, not with the badge (badge width + gap). */
export const STEP_NOTE_INDENT = "pl-8";

const BADGE = "grid shrink-0 place-items-center rounded-full font-extrabold leading-none transition-all duration-300";
const BADGE_SIZE = { md: "mt-px h-[1.375rem] min-w-[1.375rem] px-1.5 text-[0.75rem]", lg: "h-7 min-w-7 px-1.5 text-[0.8125rem]" } as const;
const TEXT_SIZE = { md: "text-[0.8125rem] leading-relaxed", lg: "pt-0.5 text-[0.875rem] leading-snug" } as const;
const BADGE_ACTIVE = "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/35 ring-2 ring-sky-400/45";
const BADGE_DONE = "bg-slate-500/15 text-ink-soft ring-1 ring-slate-500/20";

export function StepTitle({ number, children, group, as: Tag = "p", size = "md", className }: StepTitleProps) {
  const id = React.useId();
  const ref = React.useRef<HTMLElement>(null);
  const isActive = useActiveSteps().has(id);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    registered.set(id, { id, group, el });
    changed();
    return () => {
      registered.delete(id);
      changed();
    };
  }, [id, group]);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      aria-current={isActive ? "step" : undefined}
      data-step-active={isActive ? "true" : undefined}
      className={cn("flex items-start gap-2.5 font-bold transition-colors duration-300", TEXT_SIZE[size], isActive ? "text-sky-700 dark:text-sky-300" : "text-ink", className)}
    >
      <span aria-hidden className={cn(BADGE, BADGE_SIZE[size], isActive ? BADGE_ACTIVE : BADGE_DONE)}>
        {number}
      </span>
      <span className="min-w-0">{children}</span>
    </Tag>
  );
}
