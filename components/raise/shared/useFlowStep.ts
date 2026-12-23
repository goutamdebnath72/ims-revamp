"use client";

// components/raise/shared/useFlowStep.ts
//
// THE ONE LIST OF "WHERE THE PERSON IS WORKING NOW" on the Raise Incident page (my rule, 2026-12-20; widened 2026-12-21). Every part of the page that can wear the glow (a StepCard of a self-check, the Department and Location card, the big cards 2 and 3) tells this file
// when it appears and when it goes away, and the page's active part is worked out once from them, in the order they stand on the page (lib/step-flow.ts). While a check is going on the active part is its last step; when the check is finished and the person may raise the incident,
// the parts below it (Department and Location, card 2, card 3) enter the list as ONE GROUP and the glow walks down them: the first one not done yet. Only one check is open at a time, so one list for the whole page is enough.
//   const { ref, isActive } = useFlowStep<HTMLElement>({ group: "form", done: titleAndDescriptionFilled, enabled: checkFinished });

import * as React from "react";
import { activeStepIds, type StepEntry } from "@/lib/step-flow";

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

/** Parts that appear in one commit register one by one; I work the answer out once, after them all. */
function changed() {
  if (queued) return;
  queued = true;
  queueMicrotask(recompute);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export interface FlowStepOptions {
  /** Parts shown together share a group: the first one not done yet is the active one. A part without a group stands alone. */
  group?: string;
  /** The person has finished this part. */
  done?: boolean;
  /** false = the part is on the page but not in the flow yet: never active, never counted. Default true. */
  enabled?: boolean;
}

/** Put `ref` on the part's outer element; `isActive` says whether it wears the glow now. */
export function useFlowStep<E extends HTMLElement>({ group, done, enabled = true }: FlowStepOptions) {
  const stepId = React.useId();
  const ref = React.useRef<E>(null);
  const isActive = React.useSyncExternalStore(subscribe, () => active, () => NONE).has(stepId);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    registered.set(stepId, { id: stepId, group, done, el });
    changed();
    return () => {
      registered.delete(stepId);
      changed();
    };
  }, [stepId, group, done, enabled]);

  return { ref, isActive };
}
