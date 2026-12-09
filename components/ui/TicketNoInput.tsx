// components/ui/TicketNoInput.tsx
// THE BOX FOR A TICKET NUMBER TYPED BY HAND. It is an Input that holds the ticket number rule (lib/ticket-no.ts): six digits at most, numeric keypad on a phone, spaces dropped as they are typed, and the red line under it as soon as what is typed is not a ticket number (nothing red while it is empty).
// `error` (e.g. "not found in the directory", or "that is your own ticket") wins over the format line. `onChange` receives the cleaned ticket number, not the event.
import * as React from "react";
import { Input, type InputProps } from "./Input";
import { TICKET_NO_LENGTH, ticketNoProblem } from "dsp-shared/ticketNo";

export interface TicketNoInputProps extends Omit<InputProps, "value" | "onChange" | "maxLength" | "inputMode" | "type"> {
  value: string;
  onChange: (ticketNo: string) => void;
}

export const TicketNoInput = React.forwardRef<HTMLInputElement, TicketNoInputProps>(({ value, onChange, error, ...props }, ref) => (
  <Input
    ref={ref}
    inputMode="numeric"
    autoComplete="off"
    maxLength={TICKET_NO_LENGTH}
    value={value}
    onChange={(e) => onChange(e.target.value.trim())}
    error={error || ticketNoProblem(value)}
    {...props}
  />
));
TicketNoInput.displayName = "TicketNoInput";
