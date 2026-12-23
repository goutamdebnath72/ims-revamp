"use client";

// components/incident/action/TypePriorityRow.tsx
// THE ADMIN'S TWO CHANGES: the incident's type (with the lock beside it) and its priority. Locks come from the server's state: a type is locked once an admin has changed it (one press on the lock unlocks it) and for good after a password reset; a New incident has neither changed yet.
import * as React from "react";
import { Lock, LockOpen } from "lucide-react";
import { Select, Tooltip } from "@/components/ui";
import { incidentTypeOptions } from "@/lib/list-options";
import type { IncidentDTO, IncidentTypeDTO } from "@/lib/types";

const PRIORITIES = ["Low", "Medium", "High"] as const;

export function TypePriorityRow({ incident, types, typesLoading, newType, onType, newPriority, onPriority, permanentlyLocked, busy, held, onUnlockType }: {
  incident: IncidentDTO; types: IncidentTypeDTO[] | undefined; typesLoading: boolean; newType: string; onType: (v: string) => void; newPriority: string; onPriority: (v: string) => void; permanentlyLocked: boolean; busy: boolean; held: boolean; onUnlockType: () => void;
}) {
  const isNew = incident.status === "New";
  const typeOptions = incidentTypeOptions(types);
  const locked = isNew || permanentlyLocked || Boolean(incident.isTypeLocked) || held;
  const lockWhy = permanentlyLocked ? "Type is permanently locked after a password reset." : incident.isTypeLocked ? "Press to unlock the type" : "Type is unlocked";
  return (
    <div className="grid gap-4 @xl:grid-cols-2">
      <div className="flex items-end gap-2">
        <Select label="Change incident type" value={newType} onValueChange={onType} options={typeOptions} disabled={isNew || typesLoading || permanentlyLocked || Boolean(incident.isTypeLocked) || held} wrapperClassName="flex-1 min-w-0" />
        <Tooltip content={lockWhy}>
          <span>
            <button type="button" onClick={onUnlockType} disabled={permanentlyLocked || !incident.isTypeLocked || busy || held} aria-label={lockWhy} className="press grid size-12 cursor-pointer place-items-center rounded-2xl border border-line bg-card-solid/50 text-ink-soft transition enabled:hover:border-primary-500/50 enabled:hover:text-ink focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50">
              {locked ? <Lock className="size-5" aria-hidden /> : <LockOpen className="size-5" aria-hidden />}
            </button>
          </span>
        </Tooltip>
      </div>
      <Select label="Change priority" value={newPriority} onValueChange={onPriority} options={PRIORITIES.map((p) => ({ value: p, label: p }))} disabled={isNew || permanentlyLocked || Boolean(incident.isPriorityLocked) || held} />
      {isNew && <p className="text-xs text-ink-soft @xl:col-span-2">The type and the priority can be changed after your first reply.</p>}
    </div>
  );
}
