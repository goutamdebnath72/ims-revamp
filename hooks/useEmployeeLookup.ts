"use client";

// hooks/useEmployeeLookup.ts
//
// LOOKS UP ONE EMPLOYEE BY THE 6-DIGIT TICKET NUMBER typed in a box, asking /api/users/<ticket> (the IMS record, with the department) once the sixth digit is in. Used for the admin's "Another User" ticket and for the ESS password reset's affected colleague, so both verify the same way.
// `found` is the person, `error` the sentence to show, `loading` while the question is on its way. Not enabled: nothing is asked and nothing is shown. Not six digits: nothing is asked and `error` says so at once (lib/ticket-no.ts).
import * as React from "react";
import type { UserSummaryDTO } from "@/lib/types";
import { isTicketNo, ticketNoProblem } from "dsp-shared/ticketNo";

export interface EmployeeLookup {
  found: UserSummaryDTO | null;
  error: string;
  loading: boolean;
}

const NONE: EmployeeLookup = { found: null, error: "", loading: false };

export function useEmployeeLookup(ticketNo: string, enabled: boolean): EmployeeLookup {
  const [state, setState] = React.useState<EmployeeLookup>(NONE);

  React.useEffect(() => {
    const ticket = ticketNo.trim();
    if (!enabled || !isTicketNo(ticket)) {
      setState({ ...NONE, error: enabled ? ticketNoProblem(ticket) : "" });
      return;
    }
    let cancelled = false;
    setState({ found: null, error: "", loading: true });
    fetch(`/api/users/${encodeURIComponent(ticket)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Employee not found in Intranet/IMS directory.");
        return (await res.json()) as UserSummaryDTO;
      })
      .then((found) => {
        if (!cancelled) setState({ found, error: "", loading: false });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ found: null, error: err.message || "Employee not found.", loading: false });
      });
    return () => {
      cancelled = true;
    };
  }, [ticketNo, enabled]);

  return state;
}
