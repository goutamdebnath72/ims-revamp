// components/incident/action/ReportRules.tsx
//
// THE TWO RULES OF A JOB REPORT, made impossible to miss (my request, 2026-12-18: a rule must be clearly visible in spite of the text around it), and the live word counter under each box.
// The numbers and words come from lib/field-report.ts, so the screen and the server rules say the same thing. All sizes are rem.
import * as React from "react";
import { CircleAlert, CircleCheck, ShieldAlert } from "lucide-react";
import { cn } from "dsp-shared/cn";
import { REPORT_MIN_WORDS, reportTextStatus } from "@/lib/field-report";

/** A loud amber card: the rules that decide whether the report is accepted. */
export function ReportRules() {
  return (
    <div role="note" className="overflow-hidden rounded-xl border-2 border-amber-500/70 bg-amber-500/12 shadow-[0_0_1.25rem_-0.25rem_rgb(245_158_11/0.55)]">
      <p className="flex items-center gap-2 bg-amber-500/25 px-3.5 py-1.5 text-[0.8125rem] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-200">
        <ShieldAlert className="size-4 shrink-0" aria-hidden /> Two rules, or the report is not accepted
      </p>
      <ol className="space-y-1.5 px-3.5 py-2.5 text-sm leading-snug text-ink">
        <li className="flex items-start gap-2.5">
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-amber-500 text-xs font-extrabold text-white">1</span>
          <span>Every box needs <strong className="rounded bg-amber-500/30 px-1 font-extrabold text-amber-900 dark:text-amber-100">at least {REPORT_MIN_WORDS} words</strong>.</span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-amber-500 text-xs font-extrabold text-white">2</span>
          <span><strong className="rounded bg-red-500/25 px-1 font-extrabold text-red-800 dark:text-red-200">&ldquo;Solved&rdquo; or &ldquo;Done&rdquo; alone is NOT accepted.</strong> Write what the issue was and what you did.</span>
        </li>
      </ol>
    </div>
  );
}

/** Under a box: grey before the person starts, red while the rule is not met, green when it is. */
export function WordMeter({ text }: { text: string }) {
  const st = reportTextStatus(text);
  const empty = st.words === 0;
  const tone = empty ? "bg-ink/8 text-ink-soft" : st.ok ? "bg-emerald-500/18 text-emerald-700 dark:text-emerald-300" : "bg-red-500/18 text-red-700 dark:text-red-300";
  const note = empty ? `Write at least ${REPORT_MIN_WORDS} words` : st.ok ? "Good" : st.enough ? "Say what really happened, not just “solved”" : `${REPORT_MIN_WORDS - st.words} more word${REPORT_MIN_WORDS - st.words === 1 ? "" : "s"} needed`;
  return (
    <p className={cn("-mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", tone)} aria-live="polite">
      {st.ok ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleAlert className="size-3.5" aria-hidden />}
      {st.words} of {REPORT_MIN_WORDS} words · {note}
    </p>
  );
}

/** The message that says why "File report" is still off: a red bar with an icon instead of small grey text. */
export function ReportProblem({ message }: { message: string }) {
  return (
    <p role="alert" className="flex min-w-0 flex-1 basis-[12rem] items-start gap-2 rounded-lg border border-red-500/50 bg-red-500/12 px-3 py-2 text-[0.8125rem] font-bold leading-snug text-red-800 dark:text-red-200">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {message}
    </p>
  );
}

/** Shown in place of the rules once the report is filed. */
export function FiledBanner() {
  return (
    <p role="status" className="flex items-center gap-2 rounded-xl border-2 border-emerald-500/60 bg-emerald-500/12 px-3.5 py-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
      <CircleCheck className="size-5 shrink-0" aria-hidden /> Your report is filed. It is now locked.
    </p>
  );
}
