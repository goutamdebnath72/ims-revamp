// lib/step-flow.ts
//
// WHICH STEP OF A SELF-CHECK IS THE ACTIVE ONE (my rule, 2026-12-20): while a person follows a check (Network, CCTV, SAP GUI, Biometric …) the step they are on is shown in bright colour, and the steps already followed go back to the normal, quiet look.
// The steps of a check appear one after the other, as the answers come in, so the step being followed is always the LAST one on the screen (or, in a group of steps shown together, the first that is not done yet: my rule, 2026-12-21). When an answer is changed and the later steps vanish, the one before becomes the active one again.
// Pure and free of the screen: components/raise/shared/StepCard.tsx gives it the steps in the order they stand on the page; lib/step-flow.test.ts guards it.

export interface StepEntry {
  /** Unique per step on the page. */
  id: string;
  /** Steps that are shown together and are done together (Biometric's Step B, C and D) share a group, and are active together. A step without a group stands alone. */
  group?: string;
  /** The person has followed this step (closed its guide, pressed its download). A step that is done goes quiet and the glow moves on to the next one of its group. */
  done?: boolean;
}

/**
 * The ids of the active steps, from the steps in the order they stand on the page.
 * A step alone: the last step is the active one. Steps shown together (a group) that end the page: the first of them that is not done yet is the active one; when all are done, the last of them (the question that ends the group).
 * Nothing when no step is shown.
 */
export function activeStepIds(steps: readonly StepEntry[]): ReadonlySet<string> {
  const last = steps[steps.length - 1];
  if (!last) return new Set();
  if (last.group === undefined) return new Set([last.id]);
  const members = steps.filter((s) => s.group === last.group);
  return new Set([(members.find((m) => !m.done) ?? last).id]);
}
