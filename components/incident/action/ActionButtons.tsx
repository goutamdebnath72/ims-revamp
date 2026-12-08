"use client";

// components/incident/action/ActionButtons.tsx
// THE BUTTONS OF EACH ROLE'S FORM, one small component per role, all in one row that wraps (each button asks for 9.5 rem and shares what is left, so they sit in one row on a wide card and stack on a narrow one). Which buttons exist and when they are on is decided by the caller from lib/incident-view-rules.ts; these only draw them.
import * as React from "react";
import { Button } from "@/components/ui";

const btn = "flex-1 basis-[9.5rem]";
export const ButtonRow = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-stretch gap-2.5">{children}</div>;

export function AdminButtons({ isNew, busy, held, hasComment, referral, showReset, showSapReset, onRefer, onReset, onSapReset, onResolve, onSubmit }: {
  isNew: boolean; busy: boolean; held: boolean; hasComment: boolean;
  /** null: no referral button; otherwise which team and whether it must wait (an unsaved type change) */
  referral: { team: "ETL" | "Telecom"; blocked: boolean } | null;
  showReset: boolean; showSapReset: boolean; onRefer: () => void; onReset: () => void; onSapReset: () => void; onResolve: () => void; onSubmit: () => void;
}) {
  return (
    <ButtonRow>
      {referral && <Button variant="outline" className={btn} disabled={referral.blocked || busy || held} onClick={onRefer}>Refer to {referral.team}</Button>}
      {showReset && <Button variant="danger" className={btn} disabled={held} onClick={onReset}>Reset ESS Password</Button>}
      {showSapReset && <Button variant="danger" className={btn} disabled={held} onClick={onSapReset}>Reset SAP Password</Button>}
      <Button variant="success" className={btn} disabled={isNew || held} onClick={onResolve}>Resolve Incident</Button>
      <Button className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Submit Update</Button>
    </ButtonRow>
  );
}

export function RequestorButtons({ canClose, busy, held, hasComment, onSubmit, onClose }: { canClose: boolean; busy: boolean; held: boolean; hasComment: boolean; onSubmit: () => void; onClose: () => void }) {
  return (
    <ButtonRow>
      <Button variant="outline" className={btn} disabled={held || busy || !hasComment} onClick={onSubmit}>Submit Update</Button>
      {canClose && <Button className={btn} disabled={held || busy} onClick={onClose}>Close Incident</Button>}
    </ButtonRow>
  );
}

/** Telecom and ETL: the same two buttons; Resolve waits until the team has put at least one update on the incident. */
export function TeamButtons({ busy, held, hasComment, hasUpdated, onResolve, onSubmit }: { busy: boolean; held: boolean; hasComment: boolean; hasUpdated: boolean; onResolve: () => void; onSubmit: () => void }) {
  return (
    <ButtonRow>
      <Button variant="success" className={btn} disabled={held || !hasUpdated} onClick={onResolve}>Resolve Incident</Button>
      <Button className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Update Comment</Button>
    </ButtonRow>
  );
}

export function AmcButtons({ busy, held, hasComment, onSubmit }: { busy: boolean; held: boolean; hasComment: boolean; onSubmit: () => void }) {
  return (
    <ButtonRow>
      <Button className={btn} loading={busy} disabled={held || !hasComment} onClick={onSubmit}>Submit Update</Button>
    </ButtonRow>
  );
}
