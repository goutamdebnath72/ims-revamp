"use client";

// components/incident/details/RaiseStory.tsx
//
// "HOW THIS INCIDENT WAS RAISED", the first card of the incident page (the owner, 2026-12-11): the whole of the raising laid out in the order it happened, so the administrator, the super administrator and, where they may see the incident, Telecom, ETL and the two vendors know what the person already tried before asking for help.
//   1. Raised: who, for whom, when, and the type and priority the person chose.
//   2. The self-check the person went through before raising (network, biometric or CCTV), step by step, with its conclusion; or the note that they asked for a visit directly.
//   3. The SAP account type (SAP password incidents).
//   4. In the person's own words: the job title and the description, without the lines the app added.
//   5. The pictures they attached (only the administrators and the person see these: components/incident/details/IncidentImages.tsx).
// Everything is read back from the incident's description by lib/raise-journey.ts; nothing extra is stored. An incident raised before the self-checks existed simply has steps 1, 4 (and 5).
// The card opens by default for the people who work on the incident, and is closed (one line of summary) for the person who raised it, who knows the story; either can toggle it.
import * as React from "react";
import { Cctv, ChevronDown, FilePlus2, Fingerprint, Flag, Images, KeyRound, MessageSquareText, MonitorCheck, MonitorCog, Route, UserRoundCheck } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { Button } from "@/components/ui";
import { when } from "@/components/search/results/shared";
import { affectedTicketOf } from "@/lib/on-behalf";
import { journeySummary, parseDescription, partTone, type CheckKind, type JourneyCheck } from "@/lib/raise-journey";
import type { IncidentDTO } from "@/lib/types";
import { IncidentImageGrid, useIncidentImages } from "./IncidentImages";
import { SapAccountDetails } from "./SapAccountDetails";

const LONG_WORDS = 300;

/** Each kind of step has its own colour on its round mark. (Whole class names, so Tailwind sees them.) */
const MARK = {
  sky: "bg-sky-500/15 text-sky-800 ring-sky-500/35 dark:bg-sky-400/20 dark:text-sky-200",
  amber: "bg-amber-500/15 text-amber-900 ring-amber-500/40 dark:bg-amber-400/20 dark:text-amber-200",
  violet: "bg-violet-500/15 text-violet-800 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-200",
  rose: "bg-rose-500/15 text-rose-800 ring-rose-500/35 dark:bg-rose-400/20 dark:text-rose-200",
  emerald: "bg-emerald-500/15 text-emerald-800 ring-emerald-500/35 dark:bg-emerald-400/20 dark:text-emerald-200",
} as const;
type Mark = keyof typeof MARK;

const CHECK_ICON: Record<CheckKind, React.ReactNode> = { connectivity: <MonitorCheck />, biometric: <Fingerprint />, cctv: <Cctv />, srm: <KeyRound />, epms: <KeyRound />, sapgui: <MonitorCog /> };

function Node({ icon, tone, title, last, children }: { icon: React.ReactNode; tone: Mark; title: string; last?: boolean; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
      <div aria-hidden className={cn("relative flex justify-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2 before:bg-ink/15", last && "before:bottom-auto before:h-5")}>
        <span className={cn("relative z-10 grid size-10 place-items-center rounded-full ring-4 ring-card-solid [&>svg]:size-[1.15rem]", MARK[tone])}>{icon}</span>
      </div>
      <div className="min-w-0 pb-5">
        <h3 className="flex min-h-10 items-center font-heading text-[0.9375rem] font-extrabold tracking-tight text-ink">{title}</h3>
        <div className="space-y-2.5 text-sm text-ink">{children}</div>
      </div>
    </li>
  );
}

const chip = "inline-flex items-center rounded-full border border-line bg-white/70 px-2.5 py-0.5 text-[0.75rem] font-semibold text-ink dark:bg-white/[0.06]";

/** One part of a step's finding: "Does Not Open: SAP" in red, "Opens: www.dsp.com" in green, others plain. */
function Part({ text }: { text: string }) {
  const t = partTone(text);
  const cut = text.indexOf(": ");
  const head = cut > 0 ? text.slice(0, cut) : "";
  const body = cut > 0 ? text.slice(cut + 2) : text;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-1.5 rounded-lg border px-2 py-0.5 text-[0.8125rem]", t === "bad" && "border-rose-500/35 bg-rose-500/10", t === "good" && "border-emerald-500/35 bg-emerald-500/10", t === "plain" && "border-line bg-white/60 dark:bg-white/[0.05]")}>
      {head && <strong className="font-bold">{head}:</strong>}
      <span>{body}</span>
    </span>
  );
}

function CheckSteps({ check }: { check: JourneyCheck }) {
  return (
    <>
      {check.direct && (
        <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[0.8125rem] font-semibold">The person did not run the self-check: they asked for a visit directly.</p>
      )}
      {check.notes.length > 0 && (
        <ul className="space-y-1 text-[0.8125rem] text-ink-soft">
          {check.notes.map((n, i) => <li key={i} className="whitespace-pre-wrap break-words">{n}</li>)}
        </ul>
      )}
      {check.steps.length > 0 && (
        <ol className="space-y-2">
          {check.steps.map((s) => (
            <li key={s.n} className="tile grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2.5 rounded-xl p-2.5">
              <span aria-hidden className="grid size-7 place-items-center rounded-full bg-ink/8 text-[0.75rem] font-bold text-ink-soft">{s.n}</span>
              <div className="min-w-0 space-y-1">
                {s.label && <p className="text-[0.8125rem] font-bold">{s.label}</p>}
                {s.parts.length > 1 || partTone(s.parts[0] ?? "") !== "plain" ? (
                  <div className="flex flex-wrap gap-1.5">{s.parts.map((p, i) => <Part key={i} text={p} />)}</div>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-[0.8125rem] leading-relaxed text-ink-soft">{s.detail}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {check.result && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/40 bg-sky-500/10 p-3">
          <Flag className="mt-0.5 size-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
          <div className="min-w-0">
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-soft">Conclusion of the self-check</p>
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[0.8125rem] font-semibold leading-relaxed">{check.result}</p>
          </div>
        </div>
      )}
    </>
  );
}

export interface RaiseStoryProps {
  incident: IncidentDTO;
  /** Opens the full description in its dialog. */
  onOpenDescription: () => void;
  /** The viewer may see the attached pictures (the administrator, the super administrator, the person it concerns). */
  showImages: boolean;
  /** Open when the page first shows (the people who work on the incident); closed for the person who raised it. */
  defaultOpen: boolean;
}

export function RaiseStory({ incident, onOpenDescription, showImages, defaultOpen }: RaiseStoryProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const parsed = React.useMemo(() => parseDescription(incident.description), [incident.description]);
  const pictures = useIncidentImages(incident.id, showImages);
  const r = incident.requestor;
  const affected = affectedTicketOf(incident);
  const chosenType = incident.originalType || incident.incidentType?.name;
  const chosenPriority = incident.originalPriority || incident.priority;
  const long = parsed.text.length > LONG_WORDS;

  const nodes: { key: string; icon: React.ReactNode; tone: Mark; title: string; body: React.ReactNode }[] = [];
  nodes.push({
    key: "raised",
    icon: <FilePlus2 />,
    tone: "sky",
    title: "Raised",
    body: (
      <>
        <p className="leading-relaxed">
          <strong>{r?.name ?? "The requestor"}</strong>
          {r?.ticketNo ? ` (#${r.ticketNo})` : ""} raised this incident on <strong>{when(incident.reportedOn).toFormat("ccc, dd MMM yyyy, h:mm a")}</strong>
          {affected ? <> on behalf of <strong>{incident.affectedUser?.name ?? `#${affected}`}</strong> (#{affected})</> : !affected && incident.jobFrom ? <> on the phone for <strong>{incident.jobFrom}</strong>, who is not a DSP employee</> : null}.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {chosenType && <span className={chip}>Type chosen: {chosenType}</span>}
          {chosenPriority && <span className={chip}>Priority chosen: {chosenPriority}</span>}
        </div>
      </>
    ),
  });
  for (const [i, c] of parsed.checks.entries()) {
    nodes.push({ key: `check-${i}`, icon: CHECK_ICON[c.kind], tone: "amber", title: `Self-check before raising: ${c.title}`, body: <CheckSteps check={c} /> });
  }
  if (parsed.sapAccount) {
    nodes.push({ key: "sap", icon: <KeyRound />, tone: "violet", title: "SAP account type", body: <SapAccountDetails line={parsed.sapAccount} /> });
  }
  nodes.push({
    key: "words",
    icon: <MessageSquareText />,
    tone: "rose",
    title: "In the person's own words",
    body: (
      <>
        {incident.jobTitle && <p className="font-bold">{incident.jobTitle}</p>}
        <p className={cn("whitespace-pre-wrap break-words leading-relaxed", long && "line-clamp-6")}>{parsed.text || "N/A"}</p>
        {long && <Button variant="ghost" size="sm" onClick={onOpenDescription} className="-ml-2">Read the full description</Button>}
      </>
    ),
  });
  if (pictures.length > 0) {
    nodes.push({ key: "pictures", icon: <Images />, tone: "violet", title: "Pictures attached", body: <IncidentImageGrid incidentId={incident.id} images={pictures} /> });
  }

  return (
    <section aria-label="How this incident was raised" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="m-0">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="press flex w-full cursor-pointer items-center gap-3 text-left">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-500/15 text-violet-700 ring-1 ring-violet-500/35 dark:bg-violet-400/20 dark:text-violet-300 dark:ring-violet-400/45"><Route className="size-5" aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-lg font-bold text-ink">How this incident was raised</span>
            <span className="mt-0.5 block text-[0.8125rem] font-medium text-ink-soft">{open ? "In the order the person went through it, from the first click to the description." : journeySummary(parsed)}</span>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-ink-soft transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
        </button>
      </h2>

      {open && (
        <ol className="mt-5">
          {nodes.map((n, i) => <Node key={n.key} icon={n.icon} tone={n.tone} title={n.title} last={i === nodes.length - 1}>{n.body}</Node>)}
        </ol>
      )}
    </section>
  );
}
