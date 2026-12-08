"use client";

// components/incident/action/ActionPanel.tsx
// THE "TAKE ACTION" CARD: a note when the form is on hold (and why), the admin's type and priority, the comment box, and the buttons of the person's role. The roles and the rules are lib/incident-view-rules.ts; the buttons are ActionButtons.tsx; this holds the three typed values and puts them together.
import * as React from "react";
import useSWR from "swr";
import { PenLine } from "lucide-react";
import { SettingsContext } from "@/context/SettingsContext";
import { useLoading } from "@/context/LoadingContext";
import { jsonFetcher } from "@/lib/fetcher";
import { INCIDENT_STATUS, INCIDENT_TYPES, USER_ROLES } from "@/lib/constants";
import { formHoldNote, type ActionFormKind } from "@/lib/incident-view-rules";
import type { UpdateInput } from "@/lib/incident-update";
import type { IncidentDTO, IncidentTypeDTO } from "@/lib/types";
import { Alert, Textarea } from "@/components/ui";
import { TypePriorityRow } from "./TypePriorityRow";
import { AdminButtons, AmcButtons, RequestorButtons, TeamButtons } from "./ActionButtons";

export interface ActionPanelProps {
  incident: IncidentDTO;
  kind: ActionFormKind;
  held: boolean;
  showResetButton: boolean;
  showSapResetButton: boolean;
  canUserClose: boolean;
  onUpdate: (data: UpdateInput) => Promise<void> | void;
  onOpenResolve: () => void;
  onOpenReset: () => void;
  onOpenSapReset: () => void;
  onOpenTelecomReferral: () => void;
  onOpenEtlReferral: () => void;
  onUserClose: () => void;
}

export function ActionPanel(p: ActionPanelProps) {
  const { incident, kind, held } = p;
  const { isSpellcheckEnabled } = React.useContext(SettingsContext);
  const { isLoading: busy } = useLoading();
  const [comment, setComment] = React.useState("");
  const [newType, setNewType] = React.useState("");
  const [newPriority, setNewPriority] = React.useState("");
  const [hasUpdated, setHasUpdated] = React.useState(false);
  const { data: types, isLoading: typesLoading } = useSWR<IncidentTypeDTO[]>(kind === "admin" ? "/api/incident-types" : null, jsonFetcher);

  React.useEffect(() => {
    setNewType(incident.incidentType?.name || "");
    setNewPriority(incident.priority || "");
    setHasUpdated((incident.auditTrail ?? []).some((e) => e.authorRole === USER_ROLES.TELECOM_USER || e.authorRole === USER_ROLES.ETL));
  }, [incident]);

  const send = async (data: UpdateInput) => {
    setComment("");
    try { await p.onUpdate(data); setHasUpdated(true); } catch (error) { console.error("Update failed", error); }
  };
  const hasComment = Boolean(comment.trim());
  const note = formHoldNote(kind, incident, held);
  const permanentlyLocked = (incident.auditTrail ?? []).some((e) => e.action === "Password Reset" || e.action === "SAP Password Reset");
  const isNew = incident.status === INCIDENT_STATUS.NEW;
  const typeChanged = newType.toLowerCase() !== (incident.incidentType?.name ?? "").toLowerCase();
  const referral = (() => {
    if (incident.status !== INCIDENT_STATUS.PROCESSED) return null;
    const t = newType.toLowerCase();
    const team = t === INCIDENT_TYPES.NETWORK.toLowerCase() ? "Telecom" : t === INCIDENT_TYPES.PC_PERIPHERALS.toLowerCase() ? "ETL" : null;
    return team ? { team, blocked: typeChanged } : null;
  })() as { team: "ETL" | "Telecom"; blocked: boolean } | null;

  return (
    <section aria-label="Take action" className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-heading text-lg font-bold text-ink">
        <span className="grid size-10 place-items-center rounded-2xl bg-primary-500/12 text-primary-700 dark:text-primary-300"><PenLine className="size-5" aria-hidden /></span>
        Take action
      </h2>
      <div className="space-y-4">
        {note && <Alert tone="info">{note}</Alert>}
        {kind === "admin" && (
          <TypePriorityRow incident={incident} types={types} typesLoading={typesLoading} newType={newType} onType={setNewType} newPriority={newPriority} onPriority={setNewPriority} permanentlyLocked={permanentlyLocked} busy={busy} held={held} onUnlockType={() => send({ action: "UNLOCK_TYPE" })} />
        )}
        <Textarea
          label="Provide a detailed update"
          required
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={held}
          spellCheck={isSpellcheckEnabled}
          placeholder={kind === "telecom" || kind === "etl" ? "Start typing to enable the Update button…" : "Provide your update here…"}
        />
        {kind === "admin" && (
          <AdminButtons isNew={isNew} busy={busy} held={held} hasComment={hasComment} referral={referral} showReset={p.showResetButton} showSapReset={p.showSapResetButton}
            onRefer={referral?.team === "ETL" ? p.onOpenEtlReferral : p.onOpenTelecomReferral} onReset={p.onOpenReset} onSapReset={p.onOpenSapReset} onResolve={p.onOpenResolve}
            onSubmit={() => send({ comment, newType: newType === incident.incidentType?.name ? null : newType, newPriority: newPriority === incident.priority ? null : newPriority })} />
        )}
        {kind === "requestor" && <RequestorButtons canClose={p.canUserClose || isNew} busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} onClose={p.onUserClose} />}
        {(kind === "telecom" || kind === "etl") && <TeamButtons busy={busy} held={held} hasComment={hasComment} hasUpdated={hasUpdated} onResolve={p.onOpenResolve} onSubmit={() => send({ comment })} />}
        {kind === "amc" && <AmcButtons busy={busy} held={held} hasComment={hasComment} onSubmit={() => send({ comment })} />}
      </div>
    </section>
  );
}
