"use client";

// components/incident/dialogs/ResetSapDialog.tsx
// RESET A SAP PASSWORD for the person the incident is about (the affected person when it was raised on their behalf, else the requestor): who it is for (name and SAIL P/No), and the admin's own password (AdminResetDialog). The reset itself is the server's (/api/admin/change-sap-password).
import * as React from "react";
import { Alert } from "@/components/ui";
import type { IncidentDTO } from "@/lib/types";
import { AdminResetDialog, PersonFacts } from "./AdminResetDialog";

export function ResetSapDialog({ open, onClose, onSuccess, incident }: { open: boolean; onClose: () => void; onSuccess: () => void; incident: IncidentDTO }) {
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
