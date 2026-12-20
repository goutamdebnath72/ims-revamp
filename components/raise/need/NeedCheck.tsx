"use client";

// components/raise/need/NeedCheck.tsx
//
// THE "WHAT DO YOU NEED?" CHECK on the Raise page, for the two incident types whose people mostly want only a PASSWORD changed (rules: lib/need-check.ts):
//   SrmTroubleshooter  - "SRM PORTAL"   (lib/srm-triage.ts):  send a mail from inside SAP;
//   EpmsTroubleshooter - "EPMS PASSWORD" (lib/epms-triage.ts): C&IT does not reset it; contact the executive who does.
// One question. A person who only wants the password changed is told what to do and leaves the form; anyone else goes on and raises the incident. Only the words differ between the two, so they are two small specs (NeedCheckSpec) for one component.
// Same contract as the other checks: it tells the form when it is complete (onStateChange), hands over its answer to be saved with the draft (onDraftChange) and takes it back (initialDraft + draftVersion). "Leave the form" is the form's own reset (onResetForm): it also deletes the saved draft.

import * as React from "react";
import { KeyRound, Mail, ShieldAlert, UserRound, Wrench } from "lucide-react";
import { Badge } from "@/components/ui";
import { ChoiceCard as Choice } from "@/components/raise/connectivity/PowerQuestions";
import { OutcomeGroup, ResolvedExitCard } from "@/components/raise/outcome";
import type { ConnectivityTriageState, NeedDraftSnapshot } from "@/components/raise/types";
import type { NeedAnswer, NeedTriage } from "@/lib/need-check";
import { SRM_ADVICE_STEPS, SRM_ADVICE_TITLE, SRM_PASSWORD_MAIL_ID, srmTriage } from "@/lib/srm-triage";
import { EPMS_ADVICE_LEAD, EPMS_ADVICE_TITLE, EPMS_PASSWORD_HANDLER_TICKET, epmsAdviceSteps, epmsContact, epmsTriage, type EpmsHandler } from "@/lib/epms-triage";
import { StepTitle } from "@/components/raise/shared/StepTitle";
import { ContactCard } from "@/components/raise/shared/ContactCard";
import { HighlightedText } from "@/components/raise/shared/HighlightedText";
import { usePersonLive } from "@/hooks/usePersonLive";

export interface NeedCheckProps {
  onResetForm: () => void;
  onStateChange: (state: ConnectivityTriageState) => void;
  initialDraft?: NeedDraftSnapshot | null;
  draftVersion?: number;
  onDraftChange?: (snapshot: NeedDraftSnapshot, lastAnchor: string) => void;
}

interface NeedCheckSpec {
  /** Name of the check, and the start of its anchors on the page. */
  heading: string;
  anchor: string;
  intro: string;
  passwordChoice: { title: string; note: string };
  otherChoice: { title: string; note: string };
  adviceTitle: string;
  adviceLead: string;
  adviceSteps: readonly string[];
  /** Words in the steps to show as a chip, e.g. an ID (optional). */
  highlight?: string;
  /** A short line under the steps (optional). */
  footnote?: { icon: React.ReactNode; text: string };
  /** The person to ring, shown as a big card under the steps (optional). */
  contact?: { name: string; designation: string | null; department: string | null; mobile: string };
  triage: (need: NeedAnswer) => NeedTriage;
}

const SRM_SPEC: NeedCheckSpec = {
  heading: "SRM Portal Check",
  anchor: "srm",
  intro: "Many people write to us only to change the login password of their SRM account. This can be done without an incident, so please answer one question first.",
  passwordChoice: { title: "Change my SRM login password", note: "I want a new password for my SRM account." },
  otherChoice: { title: "Something else is wrong", note: "My problem is not a password change." },
  adviceTitle: SRM_ADVICE_TITLE,
  adviceLead: "Please do this to get your password changed:",
  adviceSteps: SRM_ADVICE_STEPS,
  highlight: SRM_PASSWORD_MAIL_ID.toUpperCase(),
  footnote: { icon: <Mail className="size-3.5 shrink-0" />, text: "Mail from inside SAP, not from Outlook or Gmail." },
  triage: srmTriage,
};

function epmsSpec(handler: EpmsHandler | null): NeedCheckSpec {
  return {
    heading: "EPMS Password Check",
    anchor: "epms",
    intro: "Most people write to us only to reset their EPMS password. C&IT does not do this, so an incident is not needed. Please answer one question first.",
    passwordChoice: { title: "Reset my EPMS password", note: "I want a new password for my EPMS account." },
    otherChoice: { title: "Something else is wrong", note: "My problem is not a password reset." },
    adviceTitle: EPMS_ADVICE_TITLE,
    adviceLead: EPMS_ADVICE_LEAD,
    adviceSteps: epmsAdviceSteps(handler),
    contact: epmsContact(handler),
    footnote: { icon: <UserRound className="size-3.5 shrink-0" />, text: "Do not raise an incident for a password reset." },
    triage: epmsTriage,
  };
}

function NeedCheck({ spec, onResetForm, onStateChange, initialDraft, draftVersion = 0, onDraftChange }: NeedCheckProps & { spec: NeedCheckSpec }) {
  const [need, setNeed] = React.useState<NeedAnswer>("");
  const triage = React.useMemo(() => spec.triage(need), [spec, need]);

  // pressing the chosen answer again clears it
  const choose = (next: NeedAnswer) => setNeed((cur) => (cur === next ? "" : next));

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
    const restored: NeedAnswer = initialDraft.need === "password" || initialDraft.need === "other" ? initialDraft.need : "";
    lastSnapshotJsonRef.current = JSON.stringify({ need: restored });
    setNeed(restored);
  }, [initialDraft, draftVersion]);

  const needAnchor = `raise-anchor-${spec.anchor}-need`;
  const resultAnchor = `raise-anchor-${spec.anchor}-result`;
  const activeAnchor = need === "" ? needAnchor : resultAnchor;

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
          <p className="text-[0.875rem] font-bold text-ink">{spec.heading}</p>
          <Badge tone="info">Co-operation Solicited</Badge>
        </div>
        <p className="mt-1 max-w-2xl text-[0.75rem] leading-relaxed text-ink-soft">{spec.intro}</p>
      </div>

      <div id={needAnchor}>
        <StepTitle number={1}>
          What do you need? <span className="text-red-500">*</span>
        </StepTitle>
        <OutcomeGroup value={need} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Choice chosen={need === "password"} onClick={() => choose("password")} icon={<KeyRound className="size-4" />} title={spec.passwordChoice.title} note={spec.passwordChoice.note} />
          <Choice chosen={need === "other"} onClick={() => choose("other")} icon={<Wrench className="size-4" />} title={spec.otherChoice.title} note={spec.otherChoice.note} />
        </OutcomeGroup>
      </div>

      {need === "password" && (
        <div id={resultAnchor}>
          <ResolvedExitCard title={spec.adviceTitle} onExit={onResetForm} onUndo={() => setNeed("other")} undoLabel="Wait — My problem is something else">
            <span className="block">{spec.adviceLead}</span>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              {spec.adviceSteps.map((s) => (
                <li key={s}>
                  <HighlightedText text={s} highlight={spec.highlight} />
                </li>
              ))}
            </ol>
            {spec.contact && <ContactCard label="Call this executive" mobileKind="CUG mobile" {...spec.contact} />}
            {spec.footnote && (
              <span className="mt-1.5 flex items-center gap-1.5 text-[0.6875rem] font-semibold">
                {spec.footnote.icon}
                {spec.footnote.text}
              </span>
            )}
          </ResolvedExitCard>
        </div>
      )}

      {need === "other" && (
        <div id={resultAnchor} className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-4 text-[0.8125rem] leading-relaxed text-ink dark:border-sky-400/40">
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

export function SrmTroubleshooter(props: NeedCheckProps) {
  return <NeedCheck spec={SRM_SPEC} {...props} />;
}

export function EpmsTroubleshooter(props: NeedCheckProps) {
  // the executive's name, designation and department come from the database every time (lib/epms-triage.ts)
  const person = usePersonLive(EPMS_PASSWORD_HANDLER_TICKET);
  const spec = React.useMemo(() => epmsSpec(person), [person]);
  return <NeedCheck spec={spec} {...props} />;
}
