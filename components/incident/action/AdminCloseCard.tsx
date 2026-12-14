"use client";

// components/incident/action/AdminCloseCard.tsx
// WHAT THE ADMIN SEES ON A RESOLVED INCIDENT (the rules: lib/closing-rules.ts). The person who raised the incident has the first right to close it, so until they have answered or ADMIN_CLOSE_AFTER_DAYS (7) days have passed since "Resolved", the card only says who is being waited for and until when. After that the admin may close it, with the one reason "No response from the user after resolution".
import * as React from "react";
import { Hourglass, LockKeyholeOpen } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { ADMIN_CLOSE_AFTER_DAYS, adminMayCloseFrom } from "@/lib/closing-rules";
import type { IncidentDTO } from "@/lib/types";
import { nameWithDesignation } from "dsp-shared/designation";

const date = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function AdminCloseCard({ incident, onClose }: { incident: IncidentDTO; onClose: () => void }) {
  const from = adminMayCloseFrom(incident.auditTrail);
  const now = Date.now();
  const open = from === null || now >= from;
  const daysLeft = from === null ? 0 : Math.max(1, Math.ceil((from - now) / 86_400_000));
  const who = incident.requestor?.name ? nameWithDesignation(incident.requestor.name, incident.requestor.designation) : "The person who raised it";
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
