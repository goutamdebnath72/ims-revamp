"use client";

// components/incident/action/FieldReportForm.tsx
// THE REPORT OF A JOB (the rules and the words: lib/field-report.ts): what the issue was, whether a solution was provided, and the details of that. Filled in by the Network and Biometric vendors, Telecom and ETL when they have attended the job. A job is never reported as just "solved": the button stays off until all three parts are real.
import * as React from "react";
import { CircleCheck, CircleX, ClipboardCheck, Pencil } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { outcomeLabel, reportProblem, type ParsedReport, type ReportInput, type ReportOutcome } from "@/lib/field-report";
import { useRemarkCheck } from "./useRemarkCheck";
import { FiledBanner, ReportProblem, ReportRules, WordMeter } from "./ReportRules";

const CHOICE = "press flex flex-1 basis-[12rem] cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition";

export function FieldReportForm({ busy, disabled, handsBack, incidentType, filed, canCorrect, onCorrect, onSubmit }: {
  busy: boolean; disabled: boolean; incidentType?: string | null;
  /** Telecom and ETL: filing the report hands the incident back to C&IT. */ handsBack: boolean;
  /** The report this person already filed in this round: the form shows it and is locked (my rule, 2026-12-18). */ filed: ParsedReport | null;
  /** The one correction is still unused: the form offers to take the report back. */ canCorrect: boolean;
  onCorrect: () => unknown; onSubmit: (report: ReportInput) => unknown;
}) {
  const [issueFound, setIssue] = React.useState("");
  const [outcome, setOutcome] = React.useState<ReportOutcome | "">("");
  const [details, setDetails] = React.useState("");
  const problem = reportProblem({ issueFound, outcome: outcome || undefined, details });
  // the AI second opinion (lib/remark-review.ts), once the plain rules are met
  const rulesMet = problem === null;
  const cause = useRemarkCheck("cause", issueFound, rulesMet, incidentType);
  const detail = useRemarkCheck(outcome === "solved" ? "solution" : "not_solved_reason", details, rulesMet, incidentType);
  const vague = cause.state === "vague" ? `Issue found: ${cause.message}` : detail.state === "vague" ? `${outcome ? outcomeLabel(outcome) : "Details"}: ${detail.message}` : "";
  const waiting = cause.holds || detail.holds;
  const locked = filed !== null;
  const [asking, setAsking] = React.useState(false);
  // I copy the filed words into the boxes before the report is taken back, so the person corrects their own text and does not retype it
  const takeBack = async () => {
    if (!filed) return;
    setIssue(filed.issueFound); setOutcome(filed.outcome); setDetails(filed.details);
    setAsking(false);
    await onCorrect();
  };
  const shown = filed ? { issue: filed.issueFound, outcome: filed.outcome as ReportOutcome | "", details: filed.details } : { issue: issueFound, outcome, details };
  const touched = issueFound.trim() !== "" || details.trim() !== "" || outcome !== "";

  const choice = (value: ReportOutcome, icon: React.ReactNode, title: string, note: string, tone: string) => (
    <button type="button" aria-pressed={shown.outcome === value} disabled={disabled || locked} onClick={() => setOutcome(value)} className={cn(CHOICE, (locked || disabled) && "cursor-not-allowed", shown.outcome === value ? tone : "border-line bg-white/75 text-ink-soft hover:border-primary-500/45 hover:text-ink dark:bg-white/[0.04]")}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span><span className="block text-[0.8125rem] font-bold text-ink">{title}</span><span className="mt-0.5 block text-xs leading-snug text-ink-soft">{note}</span></span>
    </button>
  );

  return (
    <div className="space-y-3.5 rounded-2xl border border-primary-500/25 bg-primary-500/[0.05] p-4">
      <div className="flex items-start gap-2.5">
        <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-primary-700 dark:text-primary-300" aria-hidden />
        <div>
          <p className="text-sm font-bold text-ink">Report on the job</p>
          <p className="text-xs leading-relaxed text-ink-soft">Required for every job: what the issue was and whether you could solve it.{handsBack && " Your report hands the incident back to C&IT."}</p>
        </div>
      </div>
      {locked ? <FiledBanner /> : <ReportRules />}
      <Textarea label="1. What was the issue found?" required rows={2} value={shown.issue} onChange={(e) => setIssue(e.target.value)} disabled={disabled || locked} placeholder="e.g. UTP cable cut between the I/O box and the switch" />
      {!locked && <WordMeter text={issueFound} />}
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">2. Could you provide a solution? <span className="text-red-500">*</span></p>
        <div role="group" aria-label="Outcome" className="flex flex-wrap gap-2">
          {choice("solved", <CircleCheck className="size-4 text-emerald-600 dark:text-emerald-300" />, "Solution provided", "The problem is fixed.", "border-emerald-500/60 bg-emerald-500/12 ring-1 ring-emerald-500/30")}
          {choice("not_solved", <CircleX className="size-4 text-amber-600 dark:text-amber-300" />, "Could not provide a solution", "For example, it is beyond our scope.", "border-amber-500/60 bg-amber-500/12 ring-1 ring-amber-500/30")}
        </div>
      </div>
      {shown.outcome !== "" && (
        <>
          <Textarea label={`3. ${outcomeLabel(shown.outcome)}`} required rows={3} value={shown.details} onChange={(e) => setDetails(e.target.value)} disabled={disabled || locked} placeholder={outcome === "solved" ? "e.g. Replaced the cable, tested the port, the user confirmed" : "e.g. Fibre is cut outside the building; the Telecom team has to splice it"} />
          {!locked && <WordMeter text={details} />}
        </>
      )}
      {locked ? (
        <div className="space-y-2.5">
          <Button disabled>Report filed</Button>
          {canCorrect && !disabled && (asking ? (
            <div role="alert" className="space-y-2 rounded-xl border-2 border-amber-500/60 bg-amber-500/10 p-3">
              <p className="text-sm font-bold text-ink">Take your report back? You can do this only once.</p>
              <p className="text-xs leading-snug text-ink-soft">Your filed report is deleted at once and the form opens with your words in it, so you can correct them and file again. The admin&rsquo;s form closes again until you file.</p>
              <div className="flex flex-wrap gap-2">
                <Button once loading={busy} variant="secondary" onClick={takeBack}>Yes, take it back</Button>
                <Button variant="ghost" disabled={busy} onClick={() => setAsking(false)}>No, keep it</Button>
              </div>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setAsking(true)}><Pencil className="mr-1.5 size-4" aria-hidden />Correct my report (only once)</Button>
          ))}
          {!canCorrect && <p className="text-xs font-semibold text-ink-soft">This report is final.</p>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {(() => {
            const message = touched && problem ? problem : vague || (rulesMet && (cause.state === "checking" || detail.state === "checking") ? "Checking that it is clear…" : "");
            return message ? (touched && problem ? <ReportProblem message={message} /> : <p className="min-w-0 flex-1 basis-[12rem] text-xs font-semibold text-amber-700 dark:text-amber-300" aria-live="polite">{message}</p>) : <span className="flex-1" />;
          })()}
          <Button once loading={busy} disabled={disabled || Boolean(problem) || waiting} onClick={() => onSubmit({ issueFound, outcome: outcome as ReportOutcome, details })}>File report</Button>
        </div>
      )}
    </div>
  );
}
