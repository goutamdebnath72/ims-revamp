"use client";

// components/incident/action/ActionPanel.tsx
// THE "TAKE ACTION" CARD: a note when the form is on hold (and why), the admin's type and priority, the comment box, and the buttons of the person's role. The roles and the rules are lib/incident-view-rules.ts; the buttons are ActionButtons.tsx; this holds the three typed values and puts them together.
import * as React from "react";
import useSWR from "swr";
import { PenLine } from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { useLoading } from "@/context/LoadingContext";
import { jsonFetcher } from "@/lib/fetcher";
import { INCIDENT_STATUS, INCIDENT_TYPES } from "@/lib/constants";
import { formHoldNote, type ActionFormKind } from "@/lib/incident-view-rules";
import { ACTION_CHOICES, firstReplyProblem, firstReplyTemplate, withAction, type ReportInput } from "@/lib/field-report";
import { SEARCH_ZONE } from "@/lib/search-rules";
import { DateTime } from "luxon";
import type { UpdateInput } from "@/lib/incident-update";
import type { IncidentDTO, IncidentTypeDTO } from "@/lib/types";
import { Alert, Textarea } from "@/components/ui";
import { TypePriorityRow } from "./TypePriorityRow";
import { AdminButtons, AmcButtons, RequestorButtons } from "./ActionButtons";
import { FieldReportForm } from "./FieldReportForm";
import { AdminTroubleshootForm } from "./AdminTroubleshootForm";
import { isSystemType, referredBy, referredByDesignation } from "@/lib/sp-admin-referral";
import { nameWithDesignation } from "dsp-shared/designation";
import { isVendorReferralAction, referralProblem, referralsOf, requiresTroubleshooting, troubleshootingState, type AdminRecord } from "@/lib/troubleshooting";

export interface ActionPanelProps {
  incident: IncidentDTO;
  kind: ActionFormKind;
  held: boolean;
  showResetButton: boolean;
  showSapResetButton: boolean;
  canUserClose: boolean;
  /** The person attends jobs and the incident is in their hands: the report form is shown. */
  canReport: boolean;
  onReport: (report: ReportInput) => Promise<void> | void;
  /** the admin's troubleshooting by phone, and the referral to a vendor (lib/troubleshooting.ts) */
  onRecordTroubleshooting: (record: AdminRecord) => Promise<void> | void;
  onReferVendor: (to: "network_vendor" | "biometric_vendor") => Promise<void> | void;
  onUpdate: (data: UpdateInput) => Promise<void> | void;
  onOpenResolve: () => void;
  onOpenReset: () => void;
  onOpenSapReset: () => void;
  onOpenTelecomReferral: () => void;
  onOpenEtlReferral: () => void;
  /** The admin may hand this general incident to the SP Admin, and the dialog for it. */
  canReferSpAdmin: boolean;
  onOpenSpAdminReferral: () => void;
  /** The person is the SP Admin (not only an admin): the system types are theirs to choose; an admin is not offered them. */
  isSpAdmin: boolean;
  /** The incident was handed to the SP Admin. */
  referredToSpAdmin: boolean;
  onUserClose: () => void;
}

export function ActionPanel(p: ActionPanelProps) {
  const { incident, kind, held } = p;
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const { isLoading: busy } = useLoading();
  const [comment, setComment] = React.useState("");
  const [newType, setNewType] = React.useState("");
  const [newPriority, setNewPriority] = React.useState("");
  const seededFor = React.useRef<string | null>(null);
  const { data: types, isLoading: typesLoading } = useSWR<IncidentTypeDTO[]>(kind === "admin" ? "/api/incident-types" : null, jsonFetcher);

  React.useEffect(() => {
    setNewType(incident.incidentType?.name || "");
    setNewPriority(incident.priority || "");
  }, [incident]);

  // The admin's first reply on a New incident is not "Call accepted": the screen writes who called and when, and the admin completes what he understood and what he will do (lib/field-report.ts).
  const isNew = incident.status === INCIDENT_STATUS.NEW;
  React.useEffect(() => {
    if (kind !== "admin" || !isNew || seededFor.current === incident.id) return;
    seededFor.current = incident.id;
    setComment((cur) => cur || firstReplyTemplate({ name: incident.requestor?.name, pax: incident.contactNo, areaPax: incident.areaPax, at: DateTime.now().setZone(SEARCH_ZONE).toFormat("ccc d LLL yyyy, h:mm a") }));
  }, [kind, isNew, incident.id, incident.requestor?.name, incident.contactNo, incident.areaPax]);

  const send = async (data: UpdateInput) => {
    setComment("");
    try { await p.onUpdate(data); } catch (error) { console.error("Update failed", error); }
  };
  const firstReplyIssue = kind === "admin" && isNew ? firstReplyProblem(comment) : null;
  const hasComment = Boolean(comment.trim()) && !firstReplyIssue;
  const note = formHoldNote(kind, incident, held);
  const permanentlyLocked = (incident.auditTrail ?? []).some((e) => e.action === "Password Reset" || e.action === "SAP Password Reset");
  const typeChanged = newType.toLowerCase() !== (incident.incidentType?.name ?? "").toLowerCase();
  // No referral without concrete troubleshooting (lib/troubleshooting.ts): the buttons stay off, and the reason is said, until the person's self-check is complete or the admin has recorded his own by phone.
  const referral = (() => {
    if (incident.status !== INCIDENT_STATUS.PROCESSED) return null;
    const t = newType.toLowerCase();
    const team = t === INCIDENT_TYPES.NETWORK.toLowerCase() ? "Telecom" : t === INCIDENT_TYPES.PC_PERIPHERALS.toLowerCase() ? "ETL" : null;
    return team ? { team, blocked: typeChanged || referralProblem(incident, team === "ETL" ? "etl" : "telecom") !== null } : null;
  })() as { team: "ETL" | "Telecom"; blocked: boolean } | null;
  const vendorKind = incident.status === INCIDENT_STATUS.PROCESSED ? referralsOf(incident.incidentType?.name).find((r) => r === "network_vendor" || r === "biometric_vendor") : undefined;
  const vendorReferral = vendorKind
    ? { label: vendorKind === "network_vendor" ? "Network vendor" : "Biometric vendor", blocked: typeChanged || referralProblem(incident, vendorKind) !== null, done: (incident.auditTrail ?? []).some((e) => isVendorReferralAction(e.action)) }
    : null;
  // an admin is not offered the System types in the type list (they would take the incident out of his list): he refers it to the SP Admin instead
  const offeredTypes = p.isSpAdmin ? types : types?.filter((t) => !isSystemType(t.name) || t.name.toLowerCase() === (incident.incidentType?.name ?? "").toLowerCase());
  const stuck = referral?.blocked || vendorReferral?.blocked ? !troubleshootingState(incident).ok : false;

  return (
    <section aria-label="Take action" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-primary-500/12 text-primary-700 dark:text-primary-300"><PenLine className="size-5" aria-hidden /></span>
        Take action
      </h2>
      <div className="space-y-4">
        {note && <Alert tone="info">{note}</Alert>}
        {p.isSpAdmin && p.referredToSpAdmin && <Alert tone="info">{referredBy(incident) ? `${nameWithDesignation(referredBy(incident), referredByDesignation(incident))} (admin)` : "An admin"} referred this incident to you. The reason is in the audit trail.</Alert>}
        {kind === "admin" && (
          <TypePriorityRow incident={incident} types={offeredTypes} typesLoading={typesLoading} newType={newType} onType={setNewType} newPriority={newPriority} onPriority={setNewPriority} permanentlyLocked={permanentlyLocked} busy={busy} held={held} onUnlockType={() => send({ action: "UNLOCK_TYPE" })} />
        )}
        {kind === "admin" && incident.status === INCIDENT_STATUS.PROCESSED && requiresTroubleshooting(incident.incidentType?.name) && (
          <AdminTroubleshootForm incident={incident} busy={busy} disabled={held} onSubmit={(r) => p.onRecordTroubleshooting(r)} />
        )}
        {stuck && <Alert tone="warning">The referral buttons are off until the troubleshooting is on record (see the amber box above).</Alert>}
        {p.canReport && <FieldReportForm busy={busy} disabled={held} incidentType={incident.incidentType?.name} handsBack={kind === "telecom" || kind === "etl"} onSubmit={(r) => p.onReport(r)} />}
        <Textarea
          label={kind === "admin" && isNew ? "Your first reply to the caller" : p.canReport ? "Or add a note (progress, a question)" : "Provide a detailed update"}
          required={!p.canReport}
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={held}
          spellCheck={isSpellcheckEnabled}
          placeholder={kind === "telecom" || kind === "etl" ? "Start typing to enable the button…" : "Provide your update here…"}
          helperText={firstReplyIssue ?? undefined}
        />
        {kind === "admin" && isNew && (
          <div className="-mt-2 flex flex-wrap items-center gap-1.5" aria-label="Action planned">
            <span className="text-xs font-semibold text-ink-soft">Action planned:</span>
            {ACTION_CHOICES.map((a) => (
              <button key={a} type="button" disabled={held} onClick={() => setComment((c) => withAction(c, a))} className="press cursor-pointer rounded-full border border-line bg-white/75 px-2.5 py-0.5 text-xs font-semibold text-ink-soft transition hover:border-primary-500/45 hover:text-ink dark:bg-white/[0.04]">{a}</button>
            ))}
          </div>
        )}
        {kind === "admin" && (
          <AdminButtons isNew={isNew} busy={busy} held={held} hasComment={hasComment} referral={referral} vendorReferral={vendorReferral} showReset={p.showResetButton} showSapReset={p.showSapResetButton}
            onRefer={referral?.team === "ETL" ? p.onOpenEtlReferral : p.onOpenTelecomReferral} onReferVendor={() => (vendorKind ? p.onReferVendor(vendorKind as "network_vendor" | "biometric_vendor") : Promise.resolve())} onReset={p.onOpenReset} onSapReset={p.onOpenSapReset} onResolve={p.onOpenResolve} canReferSpAdmin={p.canReferSpAdmin} onReferSpAdmin={p.onOpenSpAdminReferral}
            onSubmit={() => send({ comment, newType: newType === incident.incidentType?.name ? null : newType, newPriority: newPriority === incident.priority ? null : newPriority })} />
        )}
        {kind === "requestor" && <RequestorButtons canClose={p.canUserClose || isNew} busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} onClose={p.onUserClose} />}
        {(kind === "telecom" || kind === "etl" || kind === "amc") && <AmcButtons busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} />}
      </div>
    </section>
  );
}
