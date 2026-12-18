"use client";

// components/incident/dialogs/ResolutionForm.tsx
// THE FORM OF A FINAL STEP: an admin or team resolves or closes (the two are a switch), a requestor closes with a reason, a requestor answers a resolution (accept and close with stars, or say it is not solved and re-open). It is shown in a dialog (ResolutionDialog) or inline in the page (the requestor's answer). The words and rules are lib/incident-update.ts. A new copy of the form starts empty each time it is shown.
import * as React from "react";
import { SettingsContext } from "@/context/SettingsContext";
import { Button, Rating, SegmentedControl, Select, Textarea } from "@/components/ui";
import { DIALOG_CONTEXTS, RESOLUTION_ACTIONS } from "@/lib/constants";
import { asksForRating, closingReasonsFor, initialResolutionAction, isAdminContext, resolutionConfirmDisabled, type ResolutionInput } from "@/lib/incident-update";
import { reportProblem, solvedReportOf } from "@/lib/field-report";
import type { AuditEntryDTO } from "@/lib/types";

export function ResolutionForm({ context, trail, onConfirm, onCancel, autoFocus }: { context: string; /** The incident's audit trail: the admin's Resolve needs a report in it (lib/field-report.ts). */ trail?: readonly AuditEntryDTO[]; onConfirm: (payload: ResolutionInput) => unknown; onCancel?: () => void; autoFocus?: boolean }) {
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const [comment, setComment] = React.useState("");
  const [rating, setRating] = React.useState(3);
  const [action, setAction] = React.useState<string>(initialResolutionAction(context));
  const reasons = closingReasonsFor(context);
  const [closingReason, setClosingReason] = React.useState(reasons.length === 1 && context === DIALOG_CONTEXTS.ADMIN_CLOSE_UNANSWERED ? reasons[0] : "");
  const [issueFound, setIssueFound] = React.useState("");
  const [solution, setSolution] = React.useState("");
  const confirming = context === DIALOG_CONTEXTS.USER_CONFIRM_RESOLUTION;
  // Resolving, or saying the solution is given, needs the issue found and the solution provided: from a report already in the incident (anybody's), else the admin writes them here.
  const giving = context === DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN && action === RESOLUTION_ACTIONS.SOLUTION_GIVEN;
  const resolving = (isAdminContext(context) && action === RESOLUTION_ACTIONS.RESOLVE) || giving;
  const existing = resolving ? solvedReportOf(trail ?? []) : null;
  const ownReport = { issueFound, outcome: "solved" as const, details: solution };
  const reportMissing = resolving && !existing && reportProblem(ownReport) !== null;
  const disabled = resolutionConfirmDisabled({ action, context, comment, closingReason }) || reportMissing;

  return (
    <div className="space-y-4">
      {isAdminContext(context) && (
        <SegmentedControl label="What to do" value={action} onChange={setAction} className="w-full [&>button]:flex-1" options={[context === DIALOG_CONTEXTS.ADMIN_SOLUTION_GIVEN ? { value: RESOLUTION_ACTIONS.SOLUTION_GIVEN, label: "Solution given" } : { value: RESOLUTION_ACTIONS.RESOLVE, label: "Resolve incident" }, { value: RESOLUTION_ACTIONS.CLOSE, label: "Close incident" }]} />
      )}
      {giving && <p className="text-sm leading-relaxed text-ink-soft">You tell the caller that the solution is given. The caller then answers: Resolved, Not resolved or Close. Your form stays off until the caller answers, for 3 days at most.</p>}
      {action === RESOLUTION_ACTIONS.CLOSE && (
        <Select label="Reason for closing" required value={closingReason} onValueChange={setClosingReason} placeholder="Choose a reason" options={closingReasonsFor(context).map((r) => ({ value: r, label: r }))} />
      )}
      {resolving && existing && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.07] p-3 text-sm leading-relaxed text-ink">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Report on file{existing.entry.author ? ` (${existing.entry.author})` : ""}</p>
          {existing.report ? (<><p className="mt-1"><span className="font-semibold">Issue found:</span> {existing.report.issueFound}</p><p><span className="font-semibold">Solution provided:</span> {existing.report.details}</p></>) : <p className="mt-1">The password was reset.</p>}
        </div>
      )}
      {resolving && !existing && (
        <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/[0.07] p-3">
          <p className="text-xs leading-relaxed text-ink-soft">No report with the issue and the solution is on this incident yet. Write them here: an incident is never resolved as just &ldquo;solved&rdquo;.</p>
          <Textarea label="Issue found" required rows={2} value={issueFound} onChange={(e) => setIssueFound(e.target.value)} autoFocus={autoFocus} />
          <Textarea label="Solution provided" required rows={2} value={solution} onChange={(e) => setSolution(e.target.value)} />
        </div>
      )}
      {!giving && <Textarea label={confirming ? "Provide feedback (comment)" : "Final comment"} required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} spellCheck={isSpellcheckEnabled} autoFocus={autoFocus && !(resolving && !existing)} />}
      {asksForRating(action, context) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span id="rating-label" className="text-sm font-semibold text-ink">Satisfaction rating</span>
          <Rating value={rating} onChange={setRating} label="Satisfaction rating" />
        </div>
      )}
      <div className="flex flex-wrap items-stretch justify-end gap-2.5 pt-1">
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
        {confirming ? (
          <>
            <Button once variant="danger" className="flex-1 basis-[11rem]" disabled={!comment.trim()} onClick={() => onConfirm({ action: RESOLUTION_ACTIONS.RE_OPEN, comment })}>This is not solved (re-open)</Button>
            <Button once variant="success" className="flex-1 basis-[11rem]" disabled={!comment.trim()} onClick={() => onConfirm({ action: RESOLUTION_ACTIONS.ACCEPT_CLOSE, comment, rating })}>Accept &amp; close incident</Button>
          </>
        ) : (
          <Button once disabled={disabled} onClick={() => onConfirm({ action, comment, rating: null, closingReason: action === RESOLUTION_ACTIONS.CLOSE ? closingReason : null, ...(resolving && !existing ? { report: ownReport } : {}) })}>
            {action === RESOLUTION_ACTIONS.SOLUTION_GIVEN ? "Confirm solution given" : action === RESOLUTION_ACTIONS.RESOLVE ? "Confirm resolution" : "Confirm closure"}
          </Button>
        )}
      </div>
    </div>
  );
}
