"use client";

// components/incident/action/ActionButtons.tsx
// THE BUTTONS OF EACH ROLE'S FORM, one small component per role, all in one row that wraps (each button asks for 9.5 rem and shares what is left, so they sit in one row on a wide card and stack on a narrow one). Which buttons exist and when they are on is decided by the caller from lib/incident-view-rules.ts; these only draw them.
import * as React from "react";
import { Button } from "@/components/ui";
import type { AnswerMode } from "@/lib/requestor-answer";

const btn = "flex-1 basis-[9.5rem]";
export const ButtonRow = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-stretch gap-2.5">{children}</div>;

export function AdminButtons({ isNew, busy, held, hasComment, resolveLabel = "Resolve Incident", referral, vendorReferral, showReset, showSapReset, onRefer, onReferVendor, onReset, onSapReset, onResolve, onSubmit, canReferSpAdmin, onReferSpAdmin }: {
  isNew: boolean; busy: boolean; held: boolean; hasComment: boolean;
  /** "Solution given" while the caller has not been asked yet; "Resolve Incident" once the caller stayed silent (lib/solution-wait.ts) */
  resolveLabel?: string;
  /** null: no referral button; otherwise which team and whether it must wait (an unsaved type change) */
  referral: { team: "ETL" | "Telecom"; blocked: boolean } | null;
  /** null: no vendor for this type; `done`: the vendor already has the job; `blocked`: the troubleshooting is not on record yet */
  vendorReferral: { label: string; blocked: boolean; done: boolean } | null;
  showReset: boolean; showSapReset: boolean; onRefer: () => void; onReferVendor: () => unknown; onReset: () => void; onSapReset: () => void; onResolve: () => void; onSubmit: () => unknown;
  /** the admin may hand this general incident to the SP Admin (lib/sp-admin-referral.ts) */
  canReferSpAdmin?: boolean; onReferSpAdmin?: () => void;
}) {
  return (
    <ButtonRow>
      {referral && <Button variant="outline" className={btn} disabled={referral.blocked || busy || held} onClick={onRefer}>Refer to {referral.team}</Button>}
      {vendorReferral && <Button variant="outline" className={btn} once disabled={vendorReferral.blocked || vendorReferral.done || busy || held} onClick={onReferVendor}>{vendorReferral.done ? `Referred to ${vendorReferral.label}` : `Refer to ${vendorReferral.label}`}</Button>}
      {canReferSpAdmin && <Button variant="outline" className={btn} disabled={busy || held} onClick={onReferSpAdmin}>Refer to SP Admin</Button>}
      {showReset && <Button variant="danger" className={btn} disabled={held} onClick={onReset}>Reset ESS Password</Button>}
      {showSapReset && <Button variant="danger" className={btn} disabled={held} onClick={onSapReset}>Reset SAP Password</Button>}
      <Button variant="success" className={btn} disabled={isNew || held} onClick={onResolve}>{resolveLabel}</Button>
      <Button once className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Submit Update</Button>
    </ButtonRow>
  );
}

export function RequestorButtons({ canClose, busy, held, hasComment, onSubmit, onClose }: { canClose: boolean; busy: boolean; held: boolean; hasComment: boolean; onSubmit: () => unknown; onClose: () => void }) {
  return (
    <ButtonRow>
      <Button once variant="outline" className={btn} disabled={held || busy || !hasComment} onClick={onSubmit}>Submit Update</Button>
      {canClose && <Button className={btn} disabled={held || busy} onClick={onClose}>Close Incident</Button>}
    </ButtonRow>
  );
}

/** THE THREE ANSWERS of the person who raised an incident once the support team has given the solution (lib/solution-wait.ts, lib/requestor-answer.ts): Resolved (it is solved, with stars), Not resolved (it is not, say what is wrong) and Close (no service needed any more, a different thing). Each opens its own dialog; there is no free comment box here, so there is no button that does nothing. */
export function RequestorAnswerButtons({ held, onAnswer }: { held: boolean; onAnswer: (mode: AnswerMode) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">The support team has given the solution. Tell them how it went.</p>
      <ButtonRow>
        <Button variant="success" className={btn} disabled={held} onClick={() => onAnswer("resolved")}>Resolved</Button>
        <Button variant="danger" className={btn} disabled={held} onClick={() => onAnswer("not_resolved")}>Not resolved</Button>
        <Button variant="secondary" className={btn} disabled={held} onClick={() => onAnswer("close")}>Close incident</Button>
      </ButtonRow>
      <p className="text-xs leading-relaxed text-ink-soft"><strong className="text-ink">Resolved</strong>: the support team solved your problem. <strong className="text-ink">Close</strong>: you do not need any service on this incident any more, for any reason.</p>
    </div>
  );
}

/** Telecom, ETL and the two vendors: add a note. Their report (the way they finish a job) is components/incident/action/FieldReportForm.tsx; resolving is the admin's alone. */
export function AmcButtons({ busy, held, hasComment, onSubmit }: { busy: boolean; held: boolean; hasComment: boolean; onSubmit: () => unknown }) {
  return (
    <ButtonRow>
      <Button once className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Submit Update</Button>
    </ButtonRow>
  );
}
