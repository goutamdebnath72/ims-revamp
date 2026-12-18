"use client";

// components/incident/action/ReopenForm.tsx
// THE RE-OPEN FORM of the person who raised an incident: why (a few words) and the button. Shared by the card of a CLOSED incident (ReopenClosedCard) and the card of an incident the person resolved themselves (ResolvedByYouCard); a re-opened incident is back with the support team and a new round of work begins (lib/closing-rules.ts).
import * as React from "react";
import { useLoading } from "@/context/LoadingContext";
import { Button, Textarea } from "@/components/ui";
import { RESOLUTION_ACTIONS } from "@/lib/constants";
import type { ResolutionInput } from "@/lib/incident-update";

export function ReopenForm({ onReopen, placeholder = "e.g. The network is down again in the same room" }: { onReopen: (p: ResolutionInput) => unknown; placeholder?: string }) {
  const { isLoading: busy } = useLoading();
  const [why, setWhy] = React.useState("");
  const enough = why.trim().split(/\s+/).filter(Boolean).length >= 2;
  return (
    <div className="space-y-3">
      <Textarea label="Why are you re-opening it?" required rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={placeholder} />
      <Button once variant="danger" loading={busy} disabled={!enough} onClick={() => onReopen({ action: RESOLUTION_ACTIONS.RE_OPEN, comment: why })}>Re-open incident</Button>
    </div>
  );
}
