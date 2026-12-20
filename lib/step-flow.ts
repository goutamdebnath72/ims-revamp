// lib/step-flow.ts
//
// WHICH STEP OF A SELF-CHECK IS THE ACTIVE ONE (my rule, 2026-12-20): while a person follows a check (Network, CCTV, SAP GUI, Biometric …) the step they are on is shown in bright colour, and the steps already followed go back to the normal, quiet look.
// The steps of a check appear one after the other, as the answers come in, so the step being followed is always the LAST one on the screen. When an answer is changed and the later steps vanish, the one before becomes the active one again.
// Pure and free of the screen: components/raise/shared/StepTitle.tsx gives it the steps in the order they stand on the page; lib/step-flow.test.ts guards it.

export interface StepEntry {
  /** Unique per step on the page. */
  id: string;
  /** Steps that are shown together and are done together (Biometric's Step B, C and D) share a group, and are active together. A step without a group stands alone. */
  group?: string;
}

/** The ids of the active steps, from the steps in the order they stand on the page: the last step, and every step in its group. Nothing when no step is shown. */
export function activeStepIds(steps: readonly StepEntry[]): ReadonlySet<string> {
  const last = steps[steps.length - 1];
  if (!last) return new Set();
  if (last.group === undefined) return new Set([last.id]);
  return new Set(steps.filter((s) => s.group === last.group).map((s) => s.id));
}
