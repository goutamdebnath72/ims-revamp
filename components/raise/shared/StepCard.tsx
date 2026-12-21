"use client";

// components/raise/shared/StepCard.tsx
//
// ONE STEP OF A SELF-CHECK AS ITS OWN CARD, the same in every check (Network, CCTV, SAP GUI, Biometric, "What do you need?", SAP password): a number badge, the question or instruction, and below it the notes and the answer buttons.
// My rule, 2026-12-20: the step the person is following is the ACTIVE card: lifted a little, with a thin red border that glows and fades (app/globals.css, .step-card). The steps already followed stay flat and quiet.
// Which step is active, nobody has to say: every StepCard tells this file when it appears and when it goes away, and the LAST one on the page is the active one (lib/step-flow.ts). A new step needs only <StepCard number={n} title="…">…</StepCard>.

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

// ---------- the card ----------

export interface StepCardProps {
  /** What the badge shows: 3, a letter ("B") or a short word ("SAP 2", "OTP 1"); a long one widens the badge into a pill. */
  number: React.ReactNode;
  /** The question or the instruction (with its red star when an answer is a must). */
  title: React.ReactNode;
  /** Something small at the right end of the title row (a "Required" / "Selected" badge). */
  aside?: React.ReactNode;
  /** The small grey text right under the question. */
  note?: React.ReactNode;
  /** The anchor the page scrolls to and restores (raise-anchor-…). */
  id?: string;
  /** Steps shown together share a group: the first one not done yet is the active one (Biometric's Step B, C and D; the remedy of a page of dsp.com). */
  group?: string;
  /** The person has followed this step (closed its guide, pressed its download): it goes quiet and the glow moves to the next step of its group (lib/step-flow.ts). */
  done?: boolean;
  /** "md" is a question; "lg" is a bigger card (SAP GUI install). */
  size?: "md" | "lg";
  className?: string;
  children?: React.ReactNode;
}

const BADGE_SIZE = { md: "h-[1.375rem] min-w-[1.375rem] px-1.5 text-[0.75rem]", lg: "h-7 min-w-7 px-1.5 text-[0.8125rem]" } as const;
const TITLE_SIZE = { md: "text-[0.8125rem] leading-relaxed", lg: "pt-0.5 text-[0.875rem] leading-snug" } as const;
const BADGE_ACTIVE = "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/40";
const BADGE_DONE = "bg-slate-500/15 text-ink-soft ring-1 ring-slate-500/20";

export function StepCard({ number, title, note, aside, id, group, done, size = "md", className, children }: StepCardProps) {
  const stepId = React.useId();
  const ref = React.useRef<HTMLElement>(null);
  const isActive = useActiveSteps().has(stepId);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    registered.set(stepId, { id: stepId, group, done, el });
    changed();
    return () => {
      registered.delete(stepId);
      changed();
    };
  }, [stepId, group, done]);

  return (
    <section
      ref={ref}
      id={id}
      aria-current={isActive ? "step" : undefined}
      data-step-active={isActive ? "true" : undefined}
      className={cn(
        "step-card rounded-2xl border bg-white/70 p-3.5 dark:bg-white/[0.03]",
        isActive ? "border-transparent" : "border-sky-500/20 dark:border-sky-400/15",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className={cn("flex items-start gap-2.5 font-bold text-ink", TITLE_SIZE[size])}>
          <span aria-hidden className={cn("mt-px grid shrink-0 place-items-center rounded-full font-extrabold leading-none transition-all duration-300", BADGE_SIZE[size], isActive ? BADGE_ACTIVE : BADGE_DONE)}>
            {number}
          </span>
          <span className="min-w-0">{title}</span>
        </h3>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
      {note && <div className="mt-1 text-[0.75rem] leading-relaxed text-ink-soft">{note}</div>}
      {children !== undefined && children !== null && <div className="mt-2.5 space-y-3">{children}</div>}
    </section>
  );
}
