"use client";

// components/incident/action/FirstReplyForm.tsx
// THE ADMIN'S FIRST REPLY ON A NEW INCIDENT, for every incident type. The admin alone judges whether the caller's problem is clear (owner, 2026-12-17: no program and no AI decides it): the call line (who called and when, facts, shown as they are), then "Is the caller's problem clear to you?" Clear / Doubtful.
//   - Clear: nothing more is written; Submit Update sends the first reply, and the next steps (resolve, refer, reset a password) open after it;
//   - Doubtful: first choose how the doubt will be cleared (phone call with the caller, or talk with a sup-admin), then write what the issue is, as understood in the end, and, in a SEPARATE box, the action planned (with quick choices that fill it).
// The answers are put together into the one labelled comment the audit trail and the server check know (composeFirstReply in lib/field-report.ts), and sent up through `onText`.
import * as React from "react";
import { ACTION_CHOICES, CLARIFY_CHOICES, composeFirstReply, type Clarified } from "@/lib/field-report";
import { ChoiceChips, SegmentedControl, Textarea } from "@/components/ui";

const ASK = "Is the caller's problem clear to you?";

export function FirstReplyForm({ line, disabled, spellCheck, onText }: { line: string; disabled: boolean; spellCheck: boolean; onText: (comment: string) => void }) {
  const [understood, setUnderstood] = React.useState<"yes" | "no" | null>(null);
  const [clarified, setClarified] = React.useState<Clarified | null>(null);
  const [issue, setIssue] = React.useState("");
  const [action, setAction] = React.useState("");

  React.useEffect(() => { onText(composeFirstReply({ line, understood, clarified, issue, action })); }, [line, understood, clarified, issue, action, onText]);

  const showIssue = understood === "no" && clarified !== null;
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">Your first reply to the caller <span className="text-danger">*</span></p>
        <p className="tile rounded-2xl px-3.5 py-2.5 text-sm font-medium text-ink">{line}</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-ink">{ASK}</p>
        <SegmentedControl className="[&_button]:px-4 [&_button]:py-2" label={ASK} value={understood ?? ""} disabled={disabled} onChange={(v) => setUnderstood(v === "yes" ? "yes" : "no")} options={[{ value: "yes", label: "Clear", tone: "success" }, { value: "no", label: "Doubtful", tone: "warning" }]} />
      </div>

      {understood === "yes" && (
        <p className="text-sm text-ink-soft">Your reply will say that the problem is clear. Press <strong className="text-ink">Submit Update</strong>; the next steps open after it.</p>
      )}

      {understood === "no" && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink">How will you clear the doubt?</p>
          <ChoiceChips label="How will you clear the doubt?" value={clarified ?? ""} options={CLARIFY_CHOICES.map((c) => ({ value: c.value, label: c.text }))} onChange={(v) => setClarified(v as Clarified)} />
        </div>
      )}

      {showIssue && (
        <Textarea
          label="After clearing the doubt, what is the issue?"
          required rows={3} value={issue} onChange={(e) => setIssue(e.target.value)} disabled={disabled} spellCheck={spellCheck}
          placeholder="Write the issue in your own words (what the caller needs)…"
        />
      )}

      {showIssue && (
        <div className="space-y-2">
          <Textarea label="Action planned" required rows={2} value={action} onChange={(e) => setAction(e.target.value)} disabled={disabled} spellCheck={spellCheck} placeholder="Write what will be done next…" />
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Quick choices">
            {ACTION_CHOICES.map((a) => (
              <button key={a} type="button" disabled={disabled} onClick={() => setAction(a)} className="press cursor-pointer rounded-full border border-line bg-white/75 px-2.5 py-0.5 text-xs font-semibold text-ink-soft transition hover:border-primary-500/45 hover:text-ink dark:bg-white/[0.04]">{a}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
