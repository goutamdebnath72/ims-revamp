"use client";

// components/raise/biometric/BamsAttendanceChecks.tsx
//
// THE TWO ATTENDANCE PROBLEMS of the Biometric (BAMS) self-check as screen pieces (the rules, the words and the phone numbers: lib/bams-attendance.ts). The answers are kept by BiometricTroubleshooter, so they go into the saved draft and the log.
//   <AbsentBranch />   "the portal shows me Absent, but I was present": the HOD first, then C&IT
//   <MachineBranch />  "the face-reading machine": which problem, the vendor's in-charge, then C&IT
// Both end the same way: the person is told whom to ring and may still raise the incident (the parent unlocks the form).

import * as React from "react";
import { CalendarX2, CircleCheck, CircleX, Clock3, PhoneCall, ScanFace, ServerOff, UserRoundCheck } from "lucide-react";
import { OutcomeGroup } from "@/components/raise/outcome";
import { ChoiceCard } from "@/components/raise/connectivity/PowerQuestions";
import { StepTitle } from "@/components/raise/shared/StepTitle";
import { usePersonLive } from "@/hooks/usePersonLive";
import { officerDesignation } from "dsp-shared/designation";
import {
  HOD_ASK,
  HOD_HEADLINE,
  HOD_QUESTION,
  MACHINE_PROBLEMS,
  NOT_IN_PORTAL_POINTS,
  afterHodAdvice,
  afterVendorAdvice,
  BAMS_CIT_CONTACT,
  BAMS_VENDOR_CONTACT,
  vendorAdvice,
  type BamsContact,
  type BamsStepAnswer,
  type MachineProblem,
} from "@/lib/bams-attendance";

const CARD = "rounded-xl border border-sky-500/30 bg-white/75 p-4 dark:border-sky-400/25 dark:bg-white/[0.03]";
const AMBER_CARD = "rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 dark:border-amber-400/45";
const TEXT = "space-y-1.5 text-[0.8125rem] leading-relaxed text-ink";
const SOFT = "text-ink-soft";

/** The person to ring, as a name line and a big tappable mobile number (the same look as the PAX chips). */
function ContactChip({ contact }: { contact: BamsContact }) {
  // a DSP officer's designation is read from the database, never written in the code
  const live = usePersonLive(contact.ticketNo);
  const designation = officerDesignation(live?.designation);
  return (
    <p className="flex flex-wrap items-center gap-2 pt-0.5 text-[0.8125rem] font-bold">
      <span>
        {contact.name}
        {designation && <span>, {designation}</span>} <span className="font-semibold text-ink-soft">({contact.role})</span>
      </span>
      <a
        href={`tel:${contact.mobile}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/25 px-2.5 py-0.5 font-mono text-[0.9375rem] text-amber-900 ring-1 ring-amber-500/50 transition hover:bg-amber-500/35 dark:text-amber-200"
      >
        <PhoneCall className="size-3.5" aria-hidden />
        {contact.mobile}
      </a>
    </p>
  );
}

/** "Did it help?" with the two answers the Biometric check uses everywhere: fixed (the person is done) or still there (go on). */
function HelpedQuestion({ number, value, onChange, question, yes, no }: { number: number; value: BamsStepAnswer; onChange: (next: Exclude<BamsStepAnswer, "">) => void; question: string; yes: string; no: string }) {
  return (
    <div className="mt-3">
      <StepTitle number={number}>
        {question} <span className="text-red-500">*</span>
      </StepTitle>
      <OutcomeGroup value={value} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <ChoiceCard chosen={value === "resolved"} onClick={() => onChange("resolved")} icon={<CircleCheck className="size-4" />} title={yes} note="No incident is needed." />
        <ChoiceCard chosen={value === "still"} onClick={() => onChange("still")} icon={<CircleX className="size-4" />} title={no} note="You will be told whom to contact next." />
      </OutcomeGroup>
    </div>
  );
}

/** The last step of both problems: C&IT's contact. Shown when the first step did not help. */
function ContactCitCard({ id, advice }: { id?: string; advice: string }) {
  return (
    <div id={id} className={AMBER_CARD}>
      <div className={TEXT}>
        <p className="font-bold">{advice}</p>
        <ContactChip contact={BAMS_CIT_CONTACT} />
        <p className={SOFT}>If it is still not solved, you may raise the incident below.</p>
      </div>
    </div>
  );
}

export interface AbsentBranchProps {
  hod: BamsStepAnswer;
  onHod: (next: Exclude<BamsStepAnswer, "">) => void;
}

/** "The portal shows me Absent, but I was present": the HOD can correct any anomaly; only if he has not, C&IT's contact. */
export function AbsentBranch({ hod, onHod }: AbsentBranchProps) {
  return (
    <div className="space-y-3">
      <div id="raise-anchor-bio-absent-hod" className={CARD}>
        <div className="flex items-start gap-2.5">
          <UserRoundCheck className="mt-0.5 size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
          <div className={TEXT}>
            <p className="font-bold">{HOD_HEADLINE}</p>
            <p className={SOFT}>{HOD_ASK}</p>
          </div>
        </div>
        <HelpedQuestion number={2} value={hod} onChange={onHod} question={HOD_QUESTION} yes="Yes, my attendance is corrected" no="No, it is still wrong" />
      </div>
      {hod === "still" && <ContactCitCard id="raise-anchor-bio-absent-cit" advice={afterHodAdvice()} />}
    </div>
  );
}

export interface MachineBranchProps {
  problem: MachineProblem;
  onProblem: (next: Exclude<MachineProblem, "">) => void;
  vendor: BamsStepAnswer;
  onVendor: (next: Exclude<BamsStepAnswer, "">) => void;
}

const PROBLEM_ICON: Record<Exclude<MachineProblem, "">, React.ReactNode> = {
  not_in_portal: <ServerOff className="size-4" />,
  time_mismatch: <Clock3 className="size-4" />,
  other: <ScanFace className="size-4" />,
};

/** The face-reading machine: which problem, the vendor's in-charge (with the assurance when the punch is safe in the machine), then C&IT. */
export function MachineBranch({ problem, onProblem, vendor, onVendor }: MachineBranchProps) {
  return (
    <div className="space-y-3">
      <div id="raise-anchor-bio-machine-kind" className={CARD}>
        <StepTitle number={2}>
          What is the problem with the face-reading machine? <span className="text-red-500">*</span>
        </StepTitle>
        <OutcomeGroup value={problem} className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MACHINE_PROBLEMS.map((p) => (
            <ChoiceCard key={p.value} chosen={problem === p.value} onClick={() => onProblem(p.value)} icon={PROBLEM_ICON[p.value]} title={p.title} note={p.note} />
          ))}
        </OutcomeGroup>
      </div>

      {problem && (
        <div id="raise-anchor-bio-machine-vendor" className={CARD}>
          <div className="flex items-start gap-2.5">
            <CalendarX2 className="mt-0.5 size-4.5 shrink-0 text-sky-600 dark:text-sky-300" />
            <div className={TEXT}>
              {problem === "not_in_portal" && (
                <ol className="list-decimal space-y-1 pl-5 font-semibold">
                  {NOT_IN_PORTAL_POINTS.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ol>
              )}
              <p className="font-bold">{vendorAdvice(problem)}</p>
              <ContactChip contact={BAMS_VENDOR_CONTACT} />
            </div>
          </div>
          <HelpedQuestion number={3} value={vendor} onChange={onVendor} question="Has the machine problem been solved?" yes="Yes, it is solved" no="No, it is still there" />
        </div>
      )}

      {problem && vendor === "still" && <ContactCitCard id="raise-anchor-bio-machine-cit" advice={afterVendorAdvice()} />}
    </div>
  );
}
