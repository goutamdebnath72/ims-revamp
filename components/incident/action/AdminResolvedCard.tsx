"use client";

// components/incident/action/AdminResolvedCard.tsx
// WHAT THE ADMIN SEES ON A RESOLVED INCIDENT: Resolved is a final ending (lib/closing-rules.ts), so there is nothing to close or accept. The card only says who resolved it: the caller (with their stars) or the support team (the caller did not answer in time).
import { CheckCircle2 } from "lucide-react";
import { Rating } from "@/components/ui";
import { resolvedByRequestor } from "@/lib/closing-rules";
import type { IncidentDTO } from "@/lib/types";
import { nameWithDesignation } from "dsp-shared/designation";

export function AdminResolvedCard({ incident }: { incident: IncidentDTO }) {
  const who = incident.requestor?.name ? nameWithDesignation(incident.requestor.name, incident.requestor.designation) : "The person who raised it";
  const byCaller = resolvedByRequestor(incident.auditTrail);
  return (
    <section aria-label="Resolved" className="glass rounded-3xl p-5 ring-1 ring-emerald-500/30 sm:p-6">
      <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="size-5" aria-hidden /></span>
        {byCaller ? "Resolved by the caller" : "Resolved"}
      </h2>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-ink-soft">
        {byCaller ? `${who} confirmed that this incident is solved. Nothing more is needed.` : `This incident is resolved. Nothing more is needed. ${who} can still re-open it for a while.`}
        {byCaller && typeof incident.rating === "number" && <Rating value={incident.rating} label="Rating" />}
      </p>
    </section>
  );
}
