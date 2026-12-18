"use client";

// components/incident/action/ResolvedByYouCard.tsx
// WHAT THE PERSON WHO RAISED AN INCIDENT SEES AFTER THEY RESOLVED IT THEMSELVES (stars and words; lib/requestor-answer.ts): a thank-you, their stars, and a way to re-open it if the problem comes back (a Resolved incident can be re-opened at any time, lib/closing-rules.ts). Nobody else needs to confirm it.
import { PartyPopper } from "lucide-react";
import { Rating } from "@/components/ui";
import type { IncidentDTO } from "@/lib/types";
import { ReopenForm } from "./ReopenForm";
import type { ResolutionInput } from "@/lib/incident-update";

export function ResolvedByYouCard({ incident, onReopen }: { incident: IncidentDTO; onReopen: (p: ResolutionInput) => unknown }) {
  return (
    <section aria-label="You resolved this incident" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><PartyPopper className="size-5" aria-hidden /></span>
        You resolved this incident
      </h2>
      <div className="space-y-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-ink-soft">
          Thank you for telling us. Your words and stars are in the history above.
          {typeof incident.rating === "number" && <Rating value={incident.rating} label="Your rating" />}
        </p>
        <p className="text-sm leading-relaxed text-ink-soft">If the problem comes back, you can re-open this incident. It goes back to the support team.</p>
        <ReopenForm onReopen={onReopen} placeholder="e.g. The password stopped working again" />
      </div>
    </section>
  );
}
