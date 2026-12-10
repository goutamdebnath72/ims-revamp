"use client";

// components/incident/details/DetailsPanel.tsx
// EVERYTHING KNOWN ABOUT THE INCIDENT, in four short cards: classification, the requestor, system and location, and the description. Facts sit in an auto-fitting grid (as many columns as the width holds, 10 rem each at least), so the panel is as good in a narrow side column as in a wide page. Empty facts are left out.
import * as React from "react";
import { Cctv, FileText, MapPin, Tag, UserRound, UsersRound } from "lucide-react";
import { affectedTicketOf } from "@/lib/on-behalf";
import type { IncidentDTO } from "@/lib/types";
import { Button } from "@/components/ui";
import { CctvSetupDiagram } from "@/components/cctv/CctvSetupDiagram";
import { isCctvIncidentType } from "@/components/raise/constants";
import { when } from "@/components/search/results/shared";
import { PriorityMark } from "../PriorityMark";
import { StatusBadge } from "../StatusBadge";
import { citName } from "dsp-shared/citName";

const LONG_DESCRIPTION = 300;

function Fact({ label, children }: { label: string; children?: React.ReactNode }) {
  if (children === undefined || children === null || children === "") return null;
  return (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

function CardTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="mb-3.5 flex items-center gap-2.5 font-heading text-base font-bold text-ink">
      <span className="grid size-8 place-items-center rounded-xl bg-primary-500/12 text-primary-700 dark:text-primary-300 [&>svg]:size-4" aria-hidden>{icon}</span>
      {children}
    </h2>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="tile rounded-2xl p-4 sm:p-5">
      <CardTitle icon={icon}>{title}</CardTitle>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-x-5 gap-y-3.5">{children}</dl>
    </section>
  );
}

export function DetailsPanel({ incident, onOpenDescription }: { incident: IncidentDTO; onOpenDescription: () => void }) {
  const r = incident.requestor;
  const affected = affectedTicketOf(incident);
  const description = incident.description ?? "";
  const isLong = description.length > LONG_DESCRIPTION;
  return (
    <div className="space-y-4">
      <Card icon={<Tag />} title="Classification">
        <Fact label="Incident no.">{incident.id}</Fact>
        <Fact label="Type">{incident.incidentType?.name}</Fact>
        {/* what the person chose when raising it, shown only when an admin has since changed it */}
        {incident.originalType && incident.originalType !== incident.incidentType?.name && <Fact label="Type chosen by the user">{incident.originalType}</Fact>}
        <Fact label="Status"><StatusBadge status={incident.status} /></Fact>
        <Fact label="Priority"><PriorityMark priority={incident.priority} /></Fact>
        {incident.originalPriority && incident.originalPriority !== incident.priority && <Fact label="Priority chosen by the user">{incident.originalPriority}</Fact>}
        <Fact label="Reported on">{when(incident.reportedOn).toFormat("dd MMM yyyy, h:mm a")}</Fact>
      </Card>

      <Card icon={<UserRound />} title="Requestor">
        <Fact label="Name">{r?.name}</Fact>
        <Fact label="Ticket no.">{r?.ticketNo}</Fact>
        <Fact label="Department">{citName(r?.department?.name)}</Fact>
        {/* the number given for THIS incident first; the number registered for the person only when it differs (older incidents have only that one) */}
        <Fact label="Contact no. (for this incident)">{incident.contactNo}</Fact>
        {r?.contactNo && r.contactNo !== incident.contactNo && <Fact label={incident.contactNo ? "Contact no. (registered)" : "Contact no."}>{r.contactNo}</Fact>}
        <Fact label="Email">{r?.emailId}</Fact>
        <Fact label="Email (NIC)">{r?.emailIdNic}</Fact>
        <Fact label="SAIL P/No">{r?.sailPNo}</Fact>
      </Card>

      {/* raised on somebody's behalf: the affected person, whose department, contact number and location these are */}
      {affected && (
        <Card icon={<UsersRound />} title="Affected person (raised on their behalf)">
          <Fact label="Name">{incident.affectedUser?.name}</Fact>
          <Fact label="Ticket no.">{affected}</Fact>
          <Fact label="Department">{citName(incident.affectedUser?.department?.name)}</Fact>
          <Fact label="SAIL P/No">{incident.affectedUser?.sailPNo}</Fact>
        </Card>
      )}

      <Card icon={<MapPin />} title="System & location">
        <Fact label="Location">{incident.location}</Fact>
        {/* given by an executive, who confirmed that it is working: the admin or a vendor can call it to talk to the people at the place */}
        <Fact label="PAX of the area (confirmed working)">{incident.areaPax}</Fact>
        <Fact label="IP address">{incident.ipAddress}</Fact>
        <Fact label="Job from">{incident.jobFrom}</Fact>
        {!incident.location && !incident.ipAddress && !incident.jobFrom && <Fact label="Details">Not given</Fact>}
      </Card>

      <section className="tile rounded-2xl p-4 sm:p-5">
        <CardTitle icon={<FileText />}>Description</CardTitle>
        <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed text-ink ${isLong ? "line-clamp-6" : ""}`}>{description || "N/A"}</p>
        {isLong && <Button variant="ghost" size="sm" onClick={onOpenDescription} className="-ml-2 mt-2">Read the full description</Button>}
      </section>

      {/* a CCTV incident: the same setup diagram as on the Raise page, for whoever handles it (administrator, super administrator, Telecom) */}
      {isCctvIncidentType(incident.incidentType?.name) && (
        <section className="tile rounded-2xl p-4 sm:p-5">
          <CardTitle icon={<Cctv />}>CCTV setup diagram</CardTitle>
          <CctvSetupDiagram />
        </section>
      )}
    </div>
  );
}
