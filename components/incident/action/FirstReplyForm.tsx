"use client";

// components/incident/action/FirstReplyForm.tsx
// THE ADMIN'S FIRST REPLY ON A NEW INCIDENT, asked in steps instead of one box: the call line (who called and when, facts, shown as they are), "Have you clearly understood the problem?" Yes / No, then
//   - Yes: write what the issue is;
//   - No: first choose how it will be understood (phone call with the caller, or talk with an sp-admin), then write what the issue is, as understood in the end;
//   - and a SEPARATE box for the action planned (with quick choices that fill it).
// The answers are put together into the one labelled comment the audit trail and the server check know (composeFirstReply in lib/field-report.ts), and sent up through `onText`.
import * as React from "react";
import { ACTION_CHOICES, CLARIFY_CHOICES, composeFirstReply, type Clarified } from "@/lib/field-report";
import { ChoiceChips, SegmentedControl, Textarea } from "@/components/ui";

const ASK = "Have you clearly understood the caller's problem?";

export function FirstReplyForm({ line, disabled, spellCheck, onText }: { line: string; disabled: boolean; spellCheck: boolean; onText: (comment: string) => void }) {
  const [understood, setUnderstood] = React.useState<"yes" | "no" | null>(null);
  const [clarified, setClarified] = React.useState<Clarified | null>(null);
  const [issue, setIssue] = React.useState("");
  const [action, setAction] = React.useState("");

  React.useEffect(() => { onText(composeFirstReply({ line, understood, clarified, issue, action })); }, [line, understood, clarified, issue, action, onText]);

  const showIssue = understood === "yes" || (understood === "no" && clarified !== null);
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-ink">Your first reply to the caller <span className="text-danger">*</span></p>
        <p className="tile rounded-2xl px-3.5 py-2.5 text-sm font-medium text-ink">{line}</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-ink">{ASK}</p>
        <SegmentedControl label={ASK} value={understood ?? ""} disabled={disabled} onChange={(v) => setUnderstood(v === "yes" ? "yes" : "no")} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} />
      </div>

      {understood === "no" && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-ink">How will you understand it?</p>
          <ChoiceChips label="How will you understand it?" value={clarified ?? ""} options={CLARIFY_CHOICES.map((c) => ({ value: c.value, label: c.text }))} onChange={(v) => setClarified(v as Clarified)} />
        </div>
      )}

      {showIssue && (
        <Textarea
          label={understood === "yes" ? "What is the issue?" : "After understanding it, what is the issue?"}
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
