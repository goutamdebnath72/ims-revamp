"use client";

// components/raise/srm/SrmTroubleshooter.tsx
//
// THE CHECK OF THE "SRM PORTAL" INCIDENT TYPE on the Raise page. The rules are lib/srm-triage.ts (read its header): one question. A person who only wants the login password of the SRM account changed is told to send a mail from inside SAP, and leaves the form; anyone else goes on and raises the incident.
// Same contract as the other checks: it tells the form when it is complete (onStateChange), hands over its answer to be saved with the draft (onDraftChange) and takes it back (initialDraft + draftVersion). "Leave the form" is the form's own reset (onResetForm): it also deletes the saved draft.

import * as React from "react";
import { KeyRound, Mail, ShieldAlert, Wrench } from "lucide-react";
import { Badge } from "@/components/ui";
import { ChoiceCard as Choice } from "@/components/raise/connectivity/PowerQuestions";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";
import type { ConnectivityTriageState, SrmDraftSnapshot } from "@/components/raise/types";
import { SRM_ADVICE_STEPS, SRM_ADVICE_TITLE, srmTriage, type SrmNeed } from "@/lib/srm-triage";

export interface SrmTroubleshooterProps {
  onResetForm: () => void;
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: SrmDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (snapshot: SrmDraftSnapshot, lastAnchor: string) => void;
}

export function SrmTroubleshooter({ onResetForm, onStateChange, initialDraft, draftVersion = 0, onDraftChange }: SrmTroubleshooterProps) {
  const [need, setNeed] = React.useState<SrmNeed>("");
  const triage = React.useMemo(() => srmTriage(need), [need]);

  // pressing the chosen answer again clears it
  const choose = (next: SrmNeed) => setNeed((cur) => (cur === next ? "" : next));

  // tell the form, only when something meant has changed
  const lastEmittedRef = React.useRef("");
  React.useEffect(() => {
    const state: ConnectivityTriageState = { isReadyToProceed: triage.ready, resolvedByUser: triage.advice, summaryLines: triage.summaryLines };
    const serialized = JSON.stringify(state);
    if (serialized === lastEmittedRef.current) return;
    lastEmittedRef.current = serialized;
    onStateChange(state);
  }, [triage, onStateChange]);

  // take a saved draft back (once for each version the form announces)
  const appliedDraftVersionRef = React.useRef(0);
  const lastSnapshotJsonRef = React.useRef("");
  React.useEffect(() => {
    if (!initialDraft || draftVersion <= 0) return;
    if (appliedDraftVersionRef.current === draftVersion) return;
    appliedDraftVersionRef.current = draftVersion;
    const restored: SrmNeed = initialDraft.need === "password" || initialDraft.need === "other" ? initialDraft.need : "";
    lastSnapshotJsonRef.current = JSON.stringify({ need: restored });
    setNeed(restored);
  }, [initialDraft, draftVersion]);

  const activeAnchor = need === "" ? "raise-anchor-srm-need" : "raise-anchor-srm-result";

  // hand the answer to the form to be saved with the draft
  React.useEffect(() => {
    if (!onDraftChange) return;
    const serialized = JSON.stringify({ need });
    if (serialized === lastSnapshotJsonRef.current) return;
    lastSnapshotJsonRef.current = serialized;
    onDraftChange({ need }, activeAnchor);
  }, [need, activeAnchor, onDraftChange]);

  return (
    <div className="space-y-4 rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-4 dark:border-sky-400/25 dark:bg-sky-950/35">
      <div className="border-b border-sky-500/15 pb-3.5 dark:border-sky-400/15">
        <div className="flex flex-wrap items-center gap-2">
          <KeyRound className="size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
          <p className="text-[0.875rem] font-bold text-ink">SRM Portal Check</p>
          <Badge tone="info">Co-operation Solicited</Badge>
        </div>
        <p className="mt-1 max-w-2xl text-[0.75rem] leading-relaxed text-ink-soft">
          Many people write to us only to change the login password of their SRM account. This can be done without an incident, so please answer one question first.
        </p>
      </div>

      <div id="raise-anchor-srm-need">
        <p className="text-[0.8125rem] font-bold text-ink">
          1. What do you need? <span className="text-red-500">*</span>
        </p>
        <OutcomeGroup value={need} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Choice chosen={need === "password"} onClick={() => choose("password")} icon={<KeyRound className="size-4" />} title="Change my SRM login password" note="I want a new password for my SRM account." />
          <Choice chosen={need === "other"} onClick={() => choose("other")} icon={<Wrench className="size-4" />} title="Something else is wrong" note="My problem is not a password change." />
        </OutcomeGroup>
      </div>

      {need === "password" && (
        <div id="raise-anchor-srm-result">
          <ResolvedExitCard title={SRM_ADVICE_TITLE} onExit={onResetForm} onUndo={() => setNeed("other")} undoLabel="Wait — My problem is something else">
            <span className="block">Please do this to get your password changed:</span>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              {SRM_ADVICE_STEPS.map((s) => (
                <li key={s} className="flex items-start gap-1.5">
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <span className="mt-1.5 flex items-center gap-1.5 text-[0.6875rem] font-semibold">
              <Mail className="size-3.5 shrink-0" />
              Mail from inside SAP, not from Outlook or Gmail.
            </span>
          </ResolvedExitCard>
        </div>
      )}

      {need === "other" && (
        <div id="raise-anchor-srm-result" className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-[0.8125rem] leading-relaxed text-ink dark:border-sky-400/40">
          <p className="font-bold">Please raise the incident for your problem.</p>
          <p className="text-ink-soft">This answer is written into the incident for the administrator. Continue below to raise it.</p>
        </div>
      )}

      {need === "" && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-500/20 bg-white/60 px-3 py-2 text-[0.75rem] text-ink-soft dark:border-sky-400/15 dark:bg-white/[0.03]">
          <ShieldAlert className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
          <span>Answer the question above to unlock Step 2.</span>
        </div>
      )}
    </div>
  );
}
