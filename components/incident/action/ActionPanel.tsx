"use client";

// components/incident/action/ActionPanel.tsx
// THE "TAKE ACTION" CARD: a note when the form is on hold (and why), the admin's type and priority, the comment box, and the buttons of the person's role. The roles and the rules are lib/incident-view-rules.ts; the buttons are ActionButtons.tsx; this holds the three typed values and puts them together.
import * as React from "react";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { PenLine } from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { useLoading } from "@/context/LoadingContext";
import { jsonFetcher } from "@/lib/fetcher";
import { INCIDENT_STATUS, INCIDENT_TYPES } from "@/lib/constants";
import { formHoldNote, type ActionFormKind } from "@/lib/incident-view-rules";
import { callLine, firstReplyProblem, type ReportInput } from "@/lib/field-report";
import { setAsideBy, setAsideNotice } from "@/lib/first-reply-race";
import { SEARCH_ZONE } from "@/lib/search-rules";
import { DateTime } from "luxon";
import { splitComment, type UpdateInput } from "@/lib/incident-update";
import type { IncidentDTO, IncidentTypeDTO } from "@/lib/types";
import { Alert, Textarea } from "@/components/ui";
import { TypePriorityRow } from "./TypePriorityRow";
import { AdminButtons, AmcButtons, RequestorAnswerButtons, RequestorButtons } from "./ActionButtons";
import { lastAnswerIsNotResolved, lastAnswerIsReopen, type AnswerMode } from "@/lib/requestor-answer";
import { FirstReplyForm } from "./FirstReplyForm";
import { canCorrectReport, filedReportOf, parseReport } from "@/lib/field-report";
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
  /** The admin has given the solution: the caller sees the three answers (lib/solution-wait.ts). */
  canUserAnswer: boolean;
  /** The caller stayed silent for the waiting days: the admin's button says Resolve again. */
  callerSilent: boolean;
  /** The person attends jobs and the incident is in their hands: the report form is shown. */
  canReport: boolean;
  onReport: (report: ReportInput) => Promise<void> | void;
  /** The team takes back the report it filed (once); the form then opens for a new one. */
  onCorrectReport: () => Promise<void> | void;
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
  /** The person who raised it opens one of the three answers (lib/requestor-answer.ts). */
  onAnswer: (mode: AnswerMode) => void;
}

export function ActionPanel(p: ActionPanelProps) {
  const { incident, kind, held } = p;
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const { isLoading: busy } = useLoading();
  const [comment, setComment] = React.useState("");
  const [newType, setNewType] = React.useState("");
  const [newPriority, setNewPriority] = React.useState("");
    const { data: types, isLoading: typesLoading } = useSWR<IncidentTypeDTO[]>(kind === "admin" ? "/api/incident-types" : null, jsonFetcher);

  React.useEffect(() => {
    setNewType(incident.incidentType?.name || "");
    setNewPriority(incident.priority || "");
  }, [incident]);

  // The admin's first reply on a New incident is not "Call accepted": the screen writes who called and when, and the admin answers the steps of FirstReplyForm (what he understood, how, and the action planned); lib/field-report.ts.
  const isNew = incident.status === INCIDENT_STATUS.NEW;
  const firstReply = kind === "admin" && isNew;
  const call = React.useMemo(
    () => callLine({ name: incident.requestor?.name, pax: incident.contactNo, areaPax: incident.areaPax, at: DateTime.now().setZone(SEARCH_ZONE).toFormat("ccc d LLL yyyy, h:mm a") }),
    // the time is taken once for this incident, when the admin opens it
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [incident.id, incident.requestor?.name, incident.contactNo, incident.areaPax],
  );
  const setReply = React.useCallback((text: string) => setComment(text), []);
  // When the first-reply form goes away (the incident is no longer New): if my reply was saved, the box starts empty; if somebody else answered first and mine was turned away, or I was still writing, what I wrote stays (a complete reply) or goes (an unfinished one) so it can be added as an ordinary comment.
  const wasFirstReply = React.useRef(firstReply);
  const commentNow = React.useRef(comment);
  commentNow.current = comment;
  const trailNow = React.useRef(incident.auditTrail);
  trailNow.current = incident.auditTrail;
  React.useEffect(() => {
    if (wasFirstReply.current && !firstReply) {
      const text = commentNow.current;
      if (firstReplyProblem(text) || (trailNow.current ?? []).some((e) => e.comment === text)) setComment("");
    }
    wasFirstReply.current = firstReply;
  }, [firstReply]);

  // The first reply this person sent, kept until it is known to stand. If a senior's first reply replaces it (or came first and turned it away) they are told here, not left to find it gone, and their text comes back to change and send as a comment (lib/first-reply-race.ts).
  const { data: session } = useSession();
  // the report this person has already filed in this round (lib/field-report.ts): the form shows it locked
  const filedEntry = filedReportOf(incident.auditTrail, session?.user?.name);
  const filedReport = filedEntry ? parseReport(filedEntry) : null;
  const sentFirst = React.useRef<string | null>(null);
  const [setAside, setSetAside] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (busy || !session?.user?.name) return;
    const by = setAsideBy(incident.auditTrail ?? [], session.user.name, sentFirst.current);
    if (!by) return;
    const text = sentFirst.current!;
    sentFirst.current = null;
    setSetAside(setAsideNotice(by, { designation: session.user.designation }));
    setComment(text);
  }, [busy, incident.auditTrail, session?.user?.name, session?.user?.designation]);

  const send = async (data: UpdateInput) => {
    if (firstReply && data.comment) sentFirst.current = data.comment;
    else { sentFirst.current = null; setSetAside(null); }
    if (!firstReply) setComment(""); // the first reply's form keeps its answers (and so the reply) if the sending fails
    try { await p.onUpdate(data); } catch (error) { console.error("Update failed", error); }
  };
  const firstReplyIssue = firstReply ? firstReplyProblem(comment) : null;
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
    ? { label: vendorKind === "network_vendor" ? "Network Team" : "Biometric Team", blocked: typeChanged || referralProblem(incident, vendorKind) !== null, done: (incident.auditTrail ?? []).some((e) => isVendorReferralAction(e.action)) }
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
        {setAside && <Alert tone="info">{setAside}</Alert>}
        {p.isSpAdmin && p.referredToSpAdmin && <Alert tone="info">{referredBy(incident) ? `${nameWithDesignation(referredBy(incident), referredByDesignation(incident))} (admin)` : "An admin"} referred this incident to you. The reason is in the audit trail.</Alert>}
        {kind === "admin" && (
          <TypePriorityRow incident={incident} types={offeredTypes} typesLoading={typesLoading} newType={newType} onType={setNewType} newPriority={newPriority} onPriority={setNewPriority} permanentlyLocked={permanentlyLocked} busy={busy} held={held} onUnlockType={() => send({ action: "UNLOCK_TYPE" })} />
        )}
        {kind === "admin" && incident.status === INCIDENT_STATUS.PROCESSED && requiresTroubleshooting(incident.incidentType?.name) && (
          <AdminTroubleshootForm incident={incident} busy={busy} disabled={held} onSubmit={(r) => p.onRecordTroubleshooting(r)} />
        )}
        {stuck && <Alert tone="warning">The referral buttons are off until the troubleshooting is on record (see the amber box above).</Alert>}
        {p.canReport && <FieldReportForm busy={busy} disabled={held} incidentType={incident.incidentType?.name} handsBack={kind === "telecom" || kind === "etl"} filed={filedReport} canCorrect={canCorrectReport(session?.user?.role, incident.status, incident.auditTrail, session?.user?.name)} onCorrect={() => p.onCorrectReport()} onSubmit={(r) => p.onReport(r)} />}
        {kind === "admin" && lastAnswerIsNotResolved(incident.auditTrail) && (
          <Alert tone="warning">The caller says it is not solved: &ldquo;{splitComment(incident.auditTrail![incident.auditTrail!.length - 1].comment).user}&rdquo; Check it and act again{p.showResetButton || p.showSapResetButton ? " (the Reset button is back if the password did not work)" : ""}.</Alert>
        )}
        {kind === "admin" && lastAnswerIsReopen(incident.auditTrail) && (
          <Alert tone="warning">The caller re-opened this incident: &ldquo;{splitComment(incident.auditTrail![incident.auditTrail!.length - 1].comment).user}&rdquo; It is a new round of work: reply, give the solution again{p.showResetButton || p.showSapResetButton ? " (the Reset button is back)" : ""}, or refer it.</Alert>
        )}
        {kind === "requestor" && p.canUserAnswer ? null : firstReply ? (
          <FirstReplyForm line={call} disabled={held} spellCheck={isSpellcheckEnabled} onText={setReply} />
        ) : (
          <Textarea
            label={p.canReport ? "Or add a note (progress, a question)" : "Provide a detailed update"}
            required={!p.canReport}
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={held}
            spellCheck={isSpellcheckEnabled}
            placeholder={kind === "telecom" || kind === "etl" ? "Start typing to enable the button…" : "Provide your update here…"}
          />
        )}
        {kind === "admin" && (
          <AdminButtons isNew={isNew} busy={busy} resolveLabel={p.callerSilent ? "Resolve Incident" : "Solution given"} held={held} hasComment={hasComment} referral={referral} vendorReferral={vendorReferral} showReset={p.showResetButton} showSapReset={p.showSapResetButton}
            onRefer={referral?.team === "ETL" ? p.onOpenEtlReferral : p.onOpenTelecomReferral} onReferVendor={() => (vendorKind ? p.onReferVendor(vendorKind as "network_vendor" | "biometric_vendor") : Promise.resolve())} onReset={p.onOpenReset} onSapReset={p.onOpenSapReset} onResolve={p.onOpenResolve} canReferSpAdmin={p.canReferSpAdmin} onReferSpAdmin={p.onOpenSpAdminReferral}
            onSubmit={() => send({ comment, firstReply: firstReply || undefined, newType: newType === incident.incidentType?.name ? null : newType, newPriority: newPriority === incident.priority ? null : newPriority })} />
        )}
        {kind === "requestor" && p.canUserAnswer && <RequestorAnswerButtons held={held} onAnswer={p.onAnswer} />}
        {kind === "requestor" && !p.canUserAnswer && <RequestorButtons canClose={p.canUserClose || isNew} busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} onClose={() => p.onAnswer("close")} />}
        {(kind === "telecom" || kind === "etl" || kind === "amc") && <AmcButtons busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} />}
      </div>
    </section>
  );
}
