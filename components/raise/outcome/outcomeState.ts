// components/raise/outcome/outcomeState.ts
// The one rule of the colour border: a success / failure question is OPEN while its answer is empty, and closed as soon as any answer is chosen. Pure, so it is tested without a browser (lib/outcome.test.ts).
export const isAwaitingOutcome = (value: string | undefined): boolean => !value;
