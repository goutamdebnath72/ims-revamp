"use client";

// components/incident/details/DetailsPanel.tsx
// THE FACTS OF THE INCIDENT, in short cards: classification, the requestor, the affected person, system and location (and the CCTV diagram). The description, the self-check the person went through and the pictures are the story in RaiseStory.tsx. Facts sit in an auto-fitting grid (as many columns as the width holds, 10 rem each at least), so the panel is as good in a narrow side column as in a wide page. Empty facts are left out.
import * as React from "react";
import { cn } from "dsp-shared/cn";
import { Cctv, MapPin, Tag, UserRound, UsersRound } from "lucide-react";
import { affectedTicketOf } from "@/lib/on-behalf";
import { parseContactPax, parseDescription } from "@/lib/raise-journey";
import type { IncidentDTO } from "@/lib/types";
import { CctvSetupDiagram } from "@/components/cctv/CctvSetupDiagram";
import { isCctvIncidentType } from "@/components/raise/constants";
import { when } from "@/components/search/results/shared";
import { PriorityMark } from "../PriorityMark";
import { StatusBadge } from "../StatusBadge";
import { citName } from "dsp-shared/citName";

function Fact({ label, children }: { label: string; children?: React.ReactNode }) {
  if (children === undefined || children === null || children === "") return null;
  return (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

/** "Yes" in green, "No" in red (the answers under a typed PAX); nothing when the question was not asked. */
function YesNo({ value }: { value: "" | "Yes" | "No" }) {
  if (!value) return null;
  return <span className={cn("font-bold", value === "Yes" ? "text-emerald-600 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300")}>{value}</span>;
}

/** Each block of the column has its own colour, so it is found at a glance: the same colour on its band, its line and its icon. (Whole class names, so Tailwind sees them.) */
const TONES = {
  sky: { band: "border-sky-500/35 from-sky-500/25 via-sky-500/10", icon: "from-sky-500 to-cyan-400 shadow-sky-500/40" },
  violet: { band: "border-violet-500/35 from-violet-500/25 via-violet-500/10", icon: "from-violet-500 to-fuchsia-400 shadow-violet-500/40" },
  amber: { band: "border-amber-500/40 from-amber-500/25 via-amber-500/10", icon: "from-amber-500 to-orange-400 shadow-amber-500/40" },
  emerald: { band: "border-emerald-500/35 from-emerald-500/25 via-emerald-500/10", icon: "from-emerald-500 to-teal-400 shadow-emerald-500/40" },
  rose: { band: "border-rose-500/35 from-rose-500/25 via-rose-500/10", icon: "from-rose-500 to-pink-400 shadow-rose-500/40" },
} as const;
type Tone = keyof typeof TONES;

/** The heading of a card: a tinted band across the card's top with a hairline under it and a solid icon, so each block of the column is easy to find when scrolling. */
function CardTitle({ icon, tone, children }: { icon: React.ReactNode; tone: Tone; children: React.ReactNode }) {
  const t = TONES[tone];
  return (
    <h2 className={cn("-mx-4 -mt-4 mb-4 flex items-center gap-3 rounded-t-2xl border-b bg-gradient-to-r to-transparent px-4 py-3 font-heading text-[1.0625rem] font-extrabold tracking-tight text-ink sm:-mx-5 sm:-mt-5 sm:px-5", t.band)}>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-md ring-1 ring-white/30 [&>svg]:size-[1.15rem]", t.icon)} aria-hidden>{icon}</span>
      {children}
    </h2>
  );
}

function Card({ icon, tone, title, children }: { icon: React.ReactNode; tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <section className="tile rounded-2xl p-4 sm:p-5">
      <CardTitle icon={icon} tone={tone}>{title}</CardTitle>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-x-5 gap-y-3.5">{children}</dl>
    </section>
  );
}

export function DetailsPanel({ incident }: { incident: IncidentDTO }) {
  const r = incident.requestor;
  const pax = React.useMemo(() => parseContactPax(parseDescription(incident.description).contactPax), [incident.description]);
  const affected = affectedTicketOf(incident);
  return (
    <div className="space-y-4">
      <Card icon={<Tag />} tone="sky" title="Classification">
        <Fact label="Incident no.">{incident.id}</Fact>
        <Fact label="Type">{incident.incidentType?.name}</Fact>
        {/* what the person chose when raising it, shown only when an admin has since changed it */}
        {incident.originalType && incident.originalType !== incident.incidentType?.name && <Fact label="Type chosen by the user">{incident.originalType}</Fact>}
        <Fact label="Status"><StatusBadge status={incident.status} /></Fact>
        <Fact label="Priority"><PriorityMark priority={incident.priority} /></Fact>
        {incident.originalPriority && incident.originalPriority !== incident.priority && <Fact label="Priority chosen by the user">{incident.originalPriority}</Fact>}
        <Fact label="Reported on">{when(incident.reportedOn).toFormat("dd MMM yyyy, h:mm a")}</Fact>
      </Card>

      <Card icon={<UserRound />} tone="violet" title="Requestor">
        <Fact label="Name">{r?.name}</Fact>
        <Fact label="Ticket no.">{r?.ticketNo}</Fact>
        <Fact label="Department">{citName(r?.department?.name)}</Fact>
        {/* the number given for THIS incident first; the number registered for the person only when it differs (older incidents have only that one) */}
        <Fact label="Contact no. (for this incident)">{incident.contactNo}</Fact>
        <Fact label="PAX is active"><YesNo value={pax.active} /></Fact>
        <Fact label="Available to talk with C&IT on it"><YesNo value={pax.available} /></Fact>
        {r?.contactNo && r.contactNo !== incident.contactNo && <Fact label={incident.contactNo ? "Contact no. (registered)" : "Contact no."}>{r.contactNo}</Fact>}
        <Fact label="Email">{r?.emailId}</Fact>
        <Fact label="Email (NIC)">{r?.emailIdNic}</Fact>
        <Fact label="SAIL P/No">{r?.sailPNo}</Fact>
      </Card>

      {/* raised on somebody's behalf: the affected person, whose department, contact number and location these are */}
      {affected && (
        <Card icon={<UsersRound />} tone="amber" title="Affected person (raised on their behalf)">
          <Fact label="Name">{incident.affectedUser?.name}</Fact>
          <Fact label="Ticket no.">{affected}</Fact>
          <Fact label="Department">{citName(incident.affectedUser?.department?.name)}</Fact>
          <Fact label="SAIL P/No">{incident.affectedUser?.sailPNo}</Fact>
        </Card>
      )}

      <Card icon={<MapPin />} tone="emerald" title="System & location">
        <Fact label="Location">{incident.location}</Fact>
        {/* given by an executive, who confirmed that it is working: the admin or a vendor can call it to talk to the people at the place */}
        <Fact label="PAX of the area (confirmed working)">{incident.areaPax}</Fact>
        <Fact label="IP address">{incident.ipAddress}</Fact>
        <Fact label="Job from">{incident.jobFrom}</Fact>
        {!incident.location && !incident.ipAddress && !incident.jobFrom && <Fact label="Details">Not given</Fact>}
      </Card>

      {/* a CCTV incident: the same setup diagram as on the Raise page, for whoever handles it (administrator, super administrator, Telecom) */}
      {isCctvIncidentType(incident.incidentType?.name) && (
        <section className="tile rounded-2xl p-4 sm:p-5">
          <CardTitle icon={<Cctv />} tone="sky">CCTV setup diagram</CardTitle>
          <CctvSetupDiagram />
        </section>
      )}
    </div>
  );
}
