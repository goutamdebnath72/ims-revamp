"use client";

// components/incident/dialogs/IncidentDialogs.tsx
// ALL THE DIALOGS OF AN INCIDENT'S PAGE, behind one value: which one is open (`open`), or none. Only one can be open at a time, so one value says it all. The page opens one with `onOpen` and each dialog closes itself through `onClose`.
import * as React from "react";
import type { IncidentDTO } from "@/lib/types";
import { ETL_REFERRAL, TELECOM_REFERRAL, type ReferralSubmitPayload } from "@/lib/referral-tasks";
import type { ResolutionInput } from "@/lib/incident-update";
import { DescriptionDialog } from "./DescriptionDialog";
import { ReferralDialog } from "./ReferralDialog";
import { SpAdminReferralDialog } from "./SpAdminReferralDialog";
import { ResetEssDialog } from "./ResetEssDialog";
import { ResetSapDialog } from "./ResetSapDialog";
import { ResolutionDialog } from "./ResolutionDialog";
import { RequestorAnswerDialog } from "./RequestorAnswerDialog";
import { supportHasActed, type AnswerMode } from "@/lib/requestor-answer";

export type OpenDialog = { kind: "resolve"; context: string } | { kind: "answer"; mode: AnswerMode } | { kind: "ess" | "sap" | "description" | "telecom" | "etl" | "spadmin" } | null;

export interface IncidentDialogsProps {
  open: OpenDialog; onClose: () => void; incident: IncidentDTO;
  onResolve: (p: ResolutionInput) => unknown; onReferral: (team: "telecom" | "etl", p: ReferralSubmitPayload) => unknown; onReferSpAdmin: (reason: string) => unknown; onPasswordReset: () => void;
}

export function IncidentDialogs({ open, onClose, incident, onResolve, onReferral, onReferSpAdmin, onPasswordReset }: IncidentDialogsProps) {
  const done = () => { onClose(); onPasswordReset(); };
  return (
    <>
      <RequestorAnswerDialog mode={open?.kind === "answer" ? open.mode : null} supportActed={supportHasActed(incident.auditTrail)} onClose={onClose} onConfirm={onResolve} />
      <ResolutionDialog open={open?.kind === "resolve"} onClose={onClose} onConfirm={onResolve} trail={incident.auditTrail} context={open?.kind === "resolve" ? open.context : ""} />
      <ResetEssDialog open={open?.kind === "ess"} onClose={onClose} onSuccess={done} incident={incident} />
      <ResetSapDialog open={open?.kind === "sap"} onClose={onClose} onSuccess={done} incident={incident} />
      <DescriptionDialog open={open?.kind === "description"} onClose={onClose} description={incident.description} />
      <ReferralDialog team={TELECOM_REFERRAL} open={open?.kind === "telecom"} onClose={onClose} onSubmit={(p) => onReferral("telecom", p)} />
      <ReferralDialog team={ETL_REFERRAL} open={open?.kind === "etl"} onClose={onClose} onSubmit={(p) => onReferral("etl", p)} />
      <SpAdminReferralDialog open={open?.kind === "spadmin"} onClose={onClose} onSubmit={onReferSpAdmin} />
    </>
  );
}
