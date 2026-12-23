"use client";

// components/incident/dialogs/ResetSapDialog.tsx
// THE ONE "RESET SAP PASSWORD" DIALOG: it looks at what the person entered when raising (the stored SAP account line, lib/raise-journey.ts) and opens the right one:
//   - a single user (own SAIL P/No): who it is for and the admin's own password;
//   - a group user (one shared SAP ID): the group's ID, what the person chose when raising ("only unlock" or "reset the password, then unlock"; final, not picked here), and the admin's own password.
// Both confirm with the admin's own password first (AdminResetDialog). The numbered "what to do next" points are for the person and are written into the audit comment (lib/sap-reset.ts), not shown here: my rule, 2026-12-23. The reset itself is the server's (/api/admin/change-sap-password), which reads the kind of account from the incident again and never trusts this screen.
import * as React from "react";
import { Alert } from "@/components/ui";
import { parseDescription, parseSapAccount } from "@/lib/raise-journey";
import { SAP_GROUP_ACTIONS, SAP_GROUP_ACTION_LABELS, askedGroupAction, type SapGroupAction } from "@/lib/sap-reset";
import type { IncidentDTO } from "@/lib/types";
import { GroupIdMark } from "../details/GroupIdMark";
import { AdminResetDialog, PersonFacts } from "./AdminResetDialog";

interface Props { open: boolean; onClose: () => void; onSuccess: () => void; incident: IncidentDTO }

export function ResetSapDialog(props: Props) {
  const account = React.useMemo(() => parseSapAccount(parseDescription(props.incident.description).sapAccount), [props.incident.description]);
  return account.mode === "group" ? <ResetGroupSapDialog {...props} loginId={account.loginId} action={askedGroupAction(account)} /> : <ResetSingleSapDialog {...props} />;
}

function ResetSingleSapDialog({ open, onClose, onSuccess, incident }: Props) {
  // the person the incident is ABOUT: the affected person when it was raised on their behalf, else the requestor
  const requestor = incident.affectedUser ?? incident.requestor;
  return (
    <AdminResetDialog
      open={open} onClose={onClose} onSuccess={onSuccess} passwordFirst
      title="SAP password reset" description="Enter your own password to confirm. SAP is not connected to this system, so this records the reset and the default password in the incident; it is done for the person this incident is about."
      endpoint="/api/admin/change-sap-password" submitLabel="Reset SAP password"
      body={() => ({ targetSailPNo: requestor?.sailPNo, incidentId: incident.id })}
      canSubmit={Boolean(requestor?.sailPNo)}
    >
      {requestor && <PersonFacts rows={[["Name", requestor.name], ["SAIL P/No", requestor.sailPNo || "Not recorded"]]} />}
      {requestor && !requestor.sailPNo && <Alert tone="warning">No SAIL P/No is recorded for this person, so the reset cannot be done from here.</Alert>}
    </AdminResetDialog>
  );
}

function ResetGroupSapDialog({ open, onClose, onSuccess, incident, loginId, action }: Props & { loginId: string; action: SapGroupAction }) {
  // what to do is the person's own choice from the raise form: final, shown here to be read, not to be picked (a changed mind is a fresh incident)
  const unlockOnly = action === SAP_GROUP_ACTIONS.UNLOCK_ONLY;
  const chosen = SAP_GROUP_ACTION_LABELS[action];
  return (
    <AdminResetDialog
      open={open} onClose={onClose} onSuccess={onSuccess} passwordFirst
      title="Group SAP ID: unlock or reset" description="Enter your own password to confirm. SAP is not connected to this system, so you do the work in SAP and this records it in the incident, for the group."
      endpoint="/api/admin/change-sap-password" submitLabel={unlockOnly ? "Unlock the ID" : "Reset password and unlock"}
      body={() => ({ incidentId: incident.id })}
      canSubmit={Boolean(loginId)}
    >
      {loginId ? <GroupIdMark loginId={loginId} size="hero" /> : <Alert tone="warning">No group SAP ID is recorded in this incident, so this cannot be done from here.</Alert>}
      <div className="tile rounded-2xl px-3.5 py-2.5 text-sm">
        <p className="font-semibold text-ink">The person chose, when raising this incident:</p>
        <p className="mt-1 font-bold text-ink">{chosen.choice}</p>
        <p className="mt-0.5 text-ink-soft">{chosen.detail}</p>
        <p className="mt-1.5 text-[0.75rem] text-ink-soft">This choice is final. If the person changes their mind, they raise a new incident.</p>
      </div>
    </AdminResetDialog>
  );
}
