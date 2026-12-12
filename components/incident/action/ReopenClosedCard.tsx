"use client";

// components/incident/action/ReopenClosedCard.tsx
// "NOT SATISFIED? RE-OPEN IT": shown to the person who raised an incident after it has been CLOSED (by themselves, or by the admin because they did not answer). For REOPEN_WINDOW_DAYS (15) days after the closing they may re-open it with a reason; after that they are asked to raise a new incident (rules: lib/closing-rules.ts). A re-opened incident is back with the support team and a new round of work begins.
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { useLoading } from "@/context/LoadingContext";
import { Button, Textarea } from "@/components/ui";
import { REOPEN_WINDOW_DAYS, closedAt, reopenClosedProblem, reopenDeadline } from "@/lib/closing-rules";
import { RESOLUTION_ACTIONS } from "@/lib/constants";
import type { ResolutionInput } from "@/lib/incident-update";
import type { IncidentDTO } from "@/lib/types";

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ReopenClosedCard({ incident, onReopen }: { incident: IncidentDTO; onReopen: (p: ResolutionInput) => unknown }) {
  const { isLoading: busy } = useLoading();
  const [why, setWhy] = React.useState("");
  const late = reopenClosedProblem(incident);
  const until = reopenDeadline(incident.auditTrail);
  const closed = closedAt(incident.auditTrail);
  const enough = why.trim().split(/\s+/).filter(Boolean).length >= 2;
  return (
    <section aria-label="Re-open this incident" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300"><RotateCcw className="size-5" aria-hidden /></span>
        Not satisfied with the resolution?
      </h2>
      {late ? (
        <p className="text-sm leading-relaxed text-ink-soft">{closed ? `This incident was closed on ${date(closed)}. ` : ""}{late}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-soft">You can re-open this incident until <strong className="text-ink">{until ? date(until) : `${REOPEN_WINDOW_DAYS} days after it was closed`}</strong>. It goes back to the support team.</p>
          <Textarea label="Why are you re-opening it?" required rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. The network is down again in the same room" />
          <Button once variant="danger" loading={busy} disabled={!enough} onClick={() => onReopen({ action: RESOLUTION_ACTIONS.RE_OPEN, comment: why })}>Re-open incident</Button>
        </div>
      )}
    </section>
  );
}
