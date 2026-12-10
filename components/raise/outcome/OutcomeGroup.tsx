// components/raise/outcome/OutcomeGroup.tsx
//
// THE ROW OF ANSWER BUTTONS under a troubleshooting question ("Did this fix it?  Yes, fixed / No, still failing"). It is the grid the buttons already sat in, plus one thing: while nobody has answered (value is empty) the buttons wear the thin turning colour
// border of outcome.css, so the eye goes to the moment a choice is due; once an answer is chosen the border is gone. Nothing else changes: the buttons keep their own look and handlers, and the group adds no element around them.
// Used by every success / failure question of the Raise Incident troubleshooters (connectivity and biometric), so they all behave alike.
//   <OutcomeGroup value={partialOutcome} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"> <button/> <button/> </OutcomeGroup>
// The buttons must be direct children (that is where the border is drawn).

import * as React from "react";
import { cn } from "dsp-shared/cn";
import { isAwaitingOutcome } from "./outcomeState";

export interface OutcomeGroupProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The answer so far; "" (or undefined) means the question is still open. */
  value: string | undefined;
  children: React.ReactNode;
}

export function OutcomeGroup({ value, className, children, ...rest }: OutcomeGroupProps) {
  return (
    <div data-outcome-group="" data-awaiting={isAwaitingOutcome(value) ? "true" : "false"} className={cn(className)} {...rest}>
      {children}
    </div>
  );
}
