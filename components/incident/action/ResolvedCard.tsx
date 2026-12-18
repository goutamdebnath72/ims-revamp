"use client";

// components/incident/action/ResolvedCard.tsx
// WHAT THE PERSON WHO RAISED AN INCIDENT SEES ON A RESOLVED INCIDENT: Resolved is a final ending (lib/closing-rules.ts), so nobody has to accept it. If they resolved it themselves (stars and words) the card thanks them and shows their stars; if the support team resolved it (after the caller stayed silent) it says so. In both cases the person can re-open it for REOPEN_WINDOW_DAYS (15) days if the problem comes back.
import { BadgeCheck, PartyPopper } from "lucide-react";
import { Rating } from "@/components/ui";
import { REOPEN_WINDOW_DAYS, reopenDeadline, reopenProblem } from "@/lib/closing-rules";
import type { IncidentDTO } from "@/lib/types";
import { ReopenForm } from "./ReopenForm";
import type { ResolutionInput } from "@/lib/incident-update";

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ResolvedCard({ incident, byYou, onReopen }: { incident: IncidentDTO; /** the person resolved it themselves (stars and words) */ byYou: boolean; onReopen: (p: ResolutionInput) => unknown }) {
  const late = reopenProblem(incident);
  const until = reopenDeadline(incident.auditTrail);
  const Icon = byYou ? PartyPopper : BadgeCheck;
  return (
    <section aria-label="This incident is resolved" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><Icon className="size-5" aria-hidden /></span>
        {byYou ? "You resolved this incident" : "This incident is resolved"}
      </h2>
      <div className="space-y-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-ink-soft">
          {byYou ? "Thank you for telling us. Your words and stars are in the history above." : "The support team resolved this incident. What was done is in the history above."}
          {byYou && typeof incident.rating === "number" && <Rating value={incident.rating} label="Your rating" />}
        </p>
        {late ? (
          <p className="text-sm leading-relaxed text-ink-soft">{late}</p>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-ink-soft">If the problem comes back, you can re-open this incident until <strong className="text-ink">{until ? date(until) : `${REOPEN_WINDOW_DAYS} days after it was resolved`}</strong>. It goes back to the support team.</p>
            <ReopenForm onReopen={onReopen} placeholder="e.g. The password stopped working again" />
          </>
        )}
      </div>
    </section>
  );
}
