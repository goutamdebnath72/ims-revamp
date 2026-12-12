"use client";

// components/incident/action/FieldReportForm.tsx
// THE REPORT OF A JOB (the rules and the words: lib/field-report.ts): what the issue was, whether a solution was provided, and the details of that. Filled in by the Network and Biometric vendors, Telecom and ETL when they have attended the job. A job is never reported as just "solved": the button stays off until all three parts are real.
import * as React from "react";
import { CircleCheck, CircleX, ClipboardCheck } from "lucide-react";
import { Button, Textarea } from "@/components/ui";
import { cn } from "dsp-shared/cn";
import { outcomeLabel, reportProblem, type ReportInput, type ReportOutcome } from "@/lib/field-report";
import { useRemarkCheck } from "./useRemarkCheck";

const CHOICE = "press flex flex-1 basis-[12rem] cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition";

export function FieldReportForm({ busy, disabled, handsBack, incidentType, onSubmit }: { busy: boolean; disabled: boolean; incidentType?: string | null; /** Telecom and ETL: filing the report hands the incident back to C&IT. */ handsBack: boolean; onSubmit: (report: ReportInput) => unknown }) {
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
  const touched = issueFound.trim() !== "" || details.trim() !== "" || outcome !== "";

  const choice = (value: ReportOutcome, icon: React.ReactNode, title: string, note: string, tone: string) => (
    <button type="button" aria-pressed={outcome === value} disabled={disabled} onClick={() => setOutcome(value)} className={cn(CHOICE, outcome === value ? tone : "border-line bg-white/75 text-ink-soft hover:border-primary-500/45 hover:text-ink dark:bg-white/[0.04]")}>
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
          <p className="text-xs leading-relaxed text-ink-soft">Required for every job: what the issue was and whether you could solve it. &ldquo;Solved&rdquo; alone is not accepted.{handsBack && " Your report hands the incident back to C&IT."}</p>
        </div>
      </div>
      <Textarea label="1. What was the issue found?" required rows={2} value={issueFound} onChange={(e) => setIssue(e.target.value)} disabled={disabled} placeholder="e.g. UTP cable cut between the I/O box and the switch" />
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">2. Could you provide a solution? <span className="text-red-500">*</span></p>
        <div role="group" aria-label="Outcome" className="flex flex-wrap gap-2">
          {choice("solved", <CircleCheck className="size-4 text-emerald-600 dark:text-emerald-300" />, "Solution provided", "The problem is fixed.", "border-emerald-500/60 bg-emerald-500/12 ring-1 ring-emerald-500/30")}
          {choice("not_solved", <CircleX className="size-4 text-amber-600 dark:text-amber-300" />, "Could not provide a solution", "For example, it is beyond our scope.", "border-amber-500/60 bg-amber-500/12 ring-1 ring-amber-500/30")}
        </div>
      </div>
      {outcome !== "" && (
        <Textarea label={`3. ${outcomeLabel(outcome)}`} required rows={3} value={details} onChange={(e) => setDetails(e.target.value)} disabled={disabled} placeholder={outcome === "solved" ? "e.g. Replaced the cable, tested the port, the user confirmed" : "e.g. Fibre is cut outside the building; the Telecom team has to splice it"} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 flex-1 basis-[12rem] text-xs text-ink-soft" aria-live="polite">{touched && problem ? problem : vague || (rulesMet && (cause.state === "checking" || detail.state === "checking") ? "Checking that it is clear…" : "")}</p>
        <Button once loading={busy} disabled={disabled || Boolean(problem) || waiting} onClick={() => onSubmit({ issueFound, outcome: outcome as ReportOutcome, details })}>File report</Button>
      </div>
    </div>
  );
}
