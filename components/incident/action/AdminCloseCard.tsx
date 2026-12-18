"use client";

// components/incident/action/AdminCloseCard.tsx
// WHAT THE ADMIN SEES ON A RESOLVED INCIDENT (the rules: lib/closing-rules.ts). The person who raised the incident has the first right to close it, so until they have answered or ADMIN_CLOSE_AFTER_DAYS (7) days have passed since "Resolved", the card only says who is being waited for and until when. After that the admin may close it, with the one reason "No response from the user after resolution".
import * as React from "react";
import { CheckCircle2, Hourglass, LockKeyholeOpen } from "lucide-react";
import { Button, Rating } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ADMIN_CLOSE_AFTER_DAYS, adminMayCloseFrom, resolvedByRequestor } from "@/lib/closing-rules";
import type { IncidentDTO } from "@/lib/types";
import { nameWithDesignation } from "dsp-shared/designation";

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function AdminCloseCard({ incident, onClose }: { incident: IncidentDTO; onClose: () => void }) {
  const from = adminMayCloseFrom(incident.auditTrail);
  const now = Date.now();
  const open = from === null || now >= from;
  const daysLeft = from === null ? 0 : Math.max(1, Math.ceil((from - now) / 86_400_000));
  const who = incident.requestor?.name ? nameWithDesignation(incident.requestor.name, incident.requestor.designation) : "The person who raised it";
  // the caller resolved it themselves (stars and words): nothing to wait for, nothing to close (lib/requestor-answer.ts)
  if (resolvedByRequestor(incident.auditTrail)) {
    return (
      <section aria-label="Resolved by the caller" className="glass rounded-3xl p-5 ring-1 ring-emerald-500/30 sm:p-6">
        <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
          <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="size-5" aria-hidden /></span>
          Resolved by the caller
        </h2>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-relaxed text-ink-soft">
          {who} confirmed that this incident is solved. Nothing more is needed.
          {typeof incident.rating === "number" && <Rating value={incident.rating} label="Rating" />}
        </p>
      </section>
    );
  }
  return (
    <section aria-label="Closing the incident" className={cn("glass rounded-3xl p-5 sm:p-6", open ? "ring-1 ring-emerald-500/30" : "")}>
      <h2 className="mb-3 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className={cn("grid size-10 place-items-center rounded-2xl", open ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-sky-500/15 text-sky-700 dark:text-sky-300")}>{open ? <LockKeyholeOpen className="size-5" aria-hidden /> : <Hourglass className="size-5" aria-hidden />}</span>
        {open ? "You can close this incident" : "Waiting for the person who raised it"}
      </h2>
      {open ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-ink-soft">{who} has not answered for {ADMIN_CLOSE_AFTER_DAYS} days since the incident was resolved. You may close it now. They can still re-open it for a while after it is closed.</p>
          <Button variant="primary" onClick={onClose}>Close incident</Button>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-ink-soft">
          {who} can accept and close it, or re-open it, until <strong className="text-ink">{date(from)}</strong> ({daysLeft} {daysLeft === 1 ? "day" : "days"} left). The person who raised an incident closes it first; you can close it after that date if there is no answer.
        </p>
      )}
    </section>
  );
}
