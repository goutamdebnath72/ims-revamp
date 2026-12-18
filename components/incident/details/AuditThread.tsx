"use client";

// components/incident/details/AuditThread.tsx
// THE HISTORY OF THE INCIDENT as a thread: one card per entry down a thin rail, a round mark with the author's initials, what was done, the words, the stars if any, who and when. The last resolving/closing entry is green. The thread scrolls inside itself (at most 65% of the window's height, so the form below stays in reach) and the page asks it to scroll to the newest entry when one arrives (`scrollToBottom`).
// "Download PDF" appears once the incident is resolved or closed; the PDF code is loaded only when it is pressed.
import * as React from "react";
import { DateTime } from "luxon";
import dynamic from "next/dynamic";
import { Download, History } from "lucide-react";
import { Badge, Button, EmptyState, Rating } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { INCIDENT_STATUS } from "@/lib/constants";
import { finalEntryIndex, initialsOf, isFinalEntry } from "@/lib/incident-view-rules";
import { SEARCH_ZONE } from "@/lib/search-rules";
import { outcomeLabel, parseReport } from "@/lib/field-report";
import { actionLabel } from "@/lib/closing-rules";
import { parseAdminRecord, type AdminRecord } from "@/lib/troubleshooting";
import type { AuditEntryDTO, IncidentDTO } from "@/lib/types";
import { PersonName } from "@/components/incident/PersonName";
import { nameWithDesignation } from "dsp-shared/designation";

// The comment renderer carries the Markdown libraries; it loads as its own chunk (still drawn on the server, so the thread does not jump).
const EditableComment = dynamic(() => import("./EditableComment").then((m) => m.EditableComment));

/** A report of a job (lib/field-report.ts) drawn as its two labelled parts, with a green or amber edge for the outcome. */
function ReportBody({ report }: { report: NonNullable<ReturnType<typeof parseReport>> }) {
  const solved = report.outcome === "solved";
  return (
    <dl className={cn("space-y-2 rounded-xl border-l-4 bg-ink/[0.03] px-3.5 py-2.5 text-sm leading-relaxed", solved ? "border-emerald-500" : "border-amber-500")}>
      <div><dt className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-ink-soft">Issue found</dt><dd className="whitespace-pre-wrap break-words text-ink">{report.issueFound}</dd></div>
      <div><dt className={cn("text-[0.6875rem] font-extrabold uppercase tracking-wider", solved ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300")}>{outcomeLabel(report.outcome)}</dt><dd className="whitespace-pre-wrap break-words text-ink">{report.details}</dd></div>
    </dl>
  );
}

/** The admin's troubleshooting by phone (lib/troubleshooting.ts), as labelled blocks: who was on the line, each check with its answer, what was found. */
function TroubleshootBody({ record }: { record: AdminRecord }) {
  return (
    <div className="space-y-2.5 rounded-xl border-l-4 border-sky-500 bg-ink/[0.03] px-3.5 py-2.5 text-sm leading-relaxed">
      <div><p className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-ink-soft">On the phone with</p><p className="text-ink">{record.contactName} ({record.contactPhone})</p></div>
      <div>
        <p className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-ink-soft">Checked together</p>
        <ul className="mt-1 space-y-1">
          {record.checks.map((c) => (
            <li key={c.question} className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
              <span className="text-ink">{c.question}</span>
              <span className={cn("shrink-0 rounded-full border px-2 text-[0.6875rem] font-bold", c.answer === "Yes" ? "border-emerald-500/50 bg-emerald-500/12" : c.answer === "No" ? "border-rose-500/50 bg-rose-500/12" : "border-line")}>{c.answer}</span>
            </li>
          ))}
        </ul>
      </div>
      <div><p className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">What was found</p><p className="whitespace-pre-wrap break-words text-ink">{record.found}</p></div>
    </div>
  );
}

export interface AuditThreadHandle { scrollToBottom: () => void }

const stamp = (value: string | Date | null | undefined) => {
  if (!value) return "";
  const dt = value instanceof Date ? DateTime.fromJSDate(value) : DateTime.fromISO(String(value));
  return dt.setZone(SEARCH_ZONE).toFormat("ccc d LLL yyyy, h:mm a");
};

export const AuditThread = React.forwardRef<AuditThreadHandle, { incident: IncidentDTO; trail: AuditEntryDTO[]; onCommentEdit: (entryId: string, newComment: string) => unknown }>(function AuditThread({ incident, trail, onCommentEdit }, ref) {
  const scroller = React.useRef<HTMLDivElement | null>(null);
  React.useImperativeHandle(ref, () => ({ scrollToBottom() { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; } }), []);
  const finished = incident.status === INCIDENT_STATUS.RESOLVED || incident.status === INCIDENT_STATUS.CLOSED;
  // the green "final" entry only while the incident is actually resolved or closed (after a re-opening, an old "Resolved" is no longer final)
  const finalAt = finished ? finalEntryIndex(trail) : -1;
  const download = async () => { const { generateIncidentPdf } = await import("@/utils/pdfGenerators"); generateIncidentPdf(incident, trail); };

  return (
    <section aria-label="Audit trail" className="glass rounded-3xl p-5 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-3 font-heading text-lg font-bold text-ink">
          <span className="grid size-10 place-items-center rounded-2xl bg-cyan-500/15 text-cyan-700 ring-1 ring-cyan-500/35 dark:bg-cyan-400/20 dark:text-cyan-300 dark:ring-cyan-400/45"><History className="size-5" aria-hidden /></span>
          Audit trail
          <Badge tone="neutral">{trail.length}</Badge>
        </h2>
        {finished && <Button size="sm" variant="primary" onClick={download} className="group font-semibold"><Download className="size-4 transition-transform group-hover:translate-y-0.5 motion-reduce:transition-none" aria-hidden />Download PDF</Button>}
      </header>

      {trail.length === 0 ? (
        <EmptyState icon={<History />} title="No history yet" level={3} className="py-8">Nothing has been recorded for this incident.</EmptyState>
      ) : (
        <div ref={scroller} tabIndex={0} aria-label="Audit trail entries" className="thin-scroll -mr-2 mt-4 max-h-[min(65dvh,50rem)] overflow-y-auto pr-2 focus-visible:outline-2 focus-visible:outline-primary-500">
          <ol>
            {trail.map((e, i) => {
              const final = i === finalAt;
              const closing = isFinalEntry(e);
              return (
                <li key={e.id} className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
                  <div aria-hidden className={cn("relative flex justify-center before:absolute before:inset-y-0 before:left-1/2 before:w-px before:-translate-x-1/2 before:bg-ink/15", i === trail.length - 1 && "before:bottom-auto before:h-5")}>
                    <span className={cn("relative z-10 grid size-10 place-items-center rounded-full text-xs font-bold ring-4 ring-card-solid", final ? "bg-emerald-500/20 text-emerald-900 ring-1 dark:text-emerald-200" : "bg-primary-500/15 text-primary-800 dark:text-primary-200")}>{initialsOf(e.author)}</span>
                  </div>
                  <div className="pb-4">
                    <article className={cn("tile rounded-2xl p-4", final && "border-emerald-500/40!")}>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <h3 className={cn("text-base font-bold", final ? "text-emerald-700 dark:text-emerald-300" : "text-ink")}>{closing ? `(${actionLabel(e.action, e.comment)} by ${nameWithDesignation(e.author, e.authorDesignation)})` : actionLabel(e.action, e.comment)}</h3>
                        <time dateTime={String(e.isEdited && e.editedAt ? e.editedAt : e.timestamp)} className="text-xs font-medium text-ink-soft">{e.isEdited && e.editedAt ? `(edited) ${stamp(e.editedAt)}` : stamp(e.timestamp)}</time>
                      </div>
                      <p className="mb-1.5 text-xs font-semibold text-ink-soft"><PersonName name={e.author} designation={e.authorDesignation} /></p>
                      {(() => { const report = parseReport(e); const record = report ? null : parseAdminRecord(e); return report ? <ReportBody report={report} /> : record ? <TroubleshootBody record={record} /> : <EditableComment entry={e} incidentStatus={incident.status} onSave={(c) => onCommentEdit(e.id, c)} />; })()}
                      {e.rating ? (
                        <div className="mt-2.5 flex items-center gap-2 text-sm text-ink-soft">
                          <span>{final ? "Final rating" : "Rating"}</span>
                          <Rating value={e.rating} muted={!final} label={final ? "Final rating" : "Rating"} />
                        </div>
                      ) : null}
                    </article>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
});
