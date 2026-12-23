"use client";

// components/incident/details/IncidentHero.tsx
// THE TOP OF AN INCIDENT'S PAGE: the back button, the title (what the person wrote as the job title), the number with a copy button, who raised it, the date and time it was raised first and loudest, the group SAP ID of a group-user SAP incident, its type, priority and status, and the progress line. One card; wide screens put the facts and the progress side by side (container query), narrow ones stack them.
import * as React from "react";
import { Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { NotificationContext } from "@/context/NotificationContext";
import { BackButton, Badge, Tooltip } from "@/components/ui";
import type { IncidentDTO } from "@/lib/types";
import { PriorityMark } from "../PriorityMark";
import { StatusBadge } from "../StatusBadge";
import { LifecycleBar } from "./LifecycleBar";
import { parseDescription, parseSapAccount } from "@/lib/raise-journey";
import { RaisedAt } from "./RaisedAt";
import { GroupIdMark } from "./GroupIdMark";
import { PersonName } from "@/components/incident/PersonName";

export function IncidentHero({ incident, onBack }: { incident: IncidentDTO; onBack: () => void }) {
  const { showNotification } = React.useContext(NotificationContext);
  const copy = async () => {
    const ok = await copyText(incident.id);
    showNotification(ok ? { title: "Copied!", message: `Incident ID ${incident.id} copied to clipboard.` } : { title: "Not copied", message: `Your browser blocked copying. The Incident ID is ${incident.id}.` }, ok ? "success" : "error");
  };
  const sap = React.useMemo(() => parseSapAccount(parseDescription(incident.description).sapAccount), [incident.description]);
  return (
    <header className="glass @container rounded-3xl p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <BackButton onClick={onBack} label="Back" />
        <div className="min-w-0 flex-1">
          {/* the date and time come first, for every incident (my rule, 2026-12-23) */}
          <div className="mb-3"><RaisedAt reportedOn={incident.reportedOn} /></div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 title={incident.jobTitle} className="min-w-0 break-words font-heading text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{incident.jobTitle}</h1>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <Tooltip content="Copy incident number">
              <button type="button" onClick={copy} className="press inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary-500/10 px-2 py-0.5 font-mono text-xs font-bold text-primary-700 transition hover:bg-primary-500/20 focus-visible:outline-2 focus-visible:outline-primary-500 dark:text-primary-300">
                #{incident.id}<Copy className="size-3.5" aria-hidden /><span className="sr-only">Copy incident number</span>
              </button>
            </Tooltip>
            <span>Raised by <strong className="font-semibold text-ink">{incident.requestor?.name ? <PersonName name={incident.requestor.name} designation={incident.requestor.designation} /> : "—"}</strong></span>
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-5 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @3xl:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={incident.status} className="px-3 py-1 text-sm" />
          <span className="rounded-full border border-line bg-card-solid/50 px-3 py-1"><PriorityMark priority={incident.priority} className="text-sm" /></span>
          {incident.incidentType?.name && <Badge tone="neutral" className="px-3 py-1 text-sm">{incident.incidentType.name}</Badge>}
          {sap.mode === "group" && <GroupIdMark loginId={sap.loginId} size="hero" />}
        </div>
        <LifecycleBar status={incident.status} />
      </div>
    </header>
  );
}
