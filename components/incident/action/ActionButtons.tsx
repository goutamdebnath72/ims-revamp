"use client";

// components/incident/action/ActionButtons.tsx
// THE BUTTONS OF EACH ROLE'S FORM, one small component per role, all in one row that wraps (each button asks for 9.5 rem and shares what is left, so they sit in one row on a wide card and stack on a narrow one). Which buttons exist and when they are on is decided by the caller from lib/incident-view-rules.ts; these only draw them.
import * as React from "react";
import { Button } from "@/components/ui";

const btn = "flex-1 basis-[9.5rem]";
export const ButtonRow = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-stretch gap-2.5">{children}</div>;

export function AdminButtons({ isNew, busy, held, hasComment, referral, vendorReferral, showReset, showSapReset, onRefer, onReferVendor, onReset, onSapReset, onResolve, onSubmit, canReferSpAdmin, onReferSpAdmin }: {
  isNew: boolean; busy: boolean; held: boolean; hasComment: boolean;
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
      <Button variant="success" className={btn} disabled={isNew || held} onClick={onResolve}>Resolve Incident</Button>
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

/** Telecom, ETL and the two vendors: add a note. Their report (the way they finish a job) is components/incident/action/FieldReportForm.tsx; resolving is the admin's alone. */
export function AmcButtons({ busy, held, hasComment, onSubmit }: { busy: boolean; held: boolean; hasComment: boolean; onSubmit: () => unknown }) {
  return (
    <ButtonRow>
      <Button once className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Submit Update</Button>
    </ButtonRow>
  );
}
