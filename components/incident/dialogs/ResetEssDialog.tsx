"use client";

// components/incident/dialogs/ResetEssDialog.tsx
// RESET AN ESS PASSWORD: the ticket number of the affected employee (filled in and fixed when the incident already names them), their details as found, and the admin's own password (AdminResetDialog). The reset itself is the server's (/api/admin/change-ess-password).
import * as React from "react";
import useSWR from "swr";
import { jsonFetcher } from "@/lib/fetcher";
import { Alert, Input } from "@/components/ui";
import type { IncidentDTO, UserSummaryDTO } from "@/lib/types";
import { AdminResetDialog, PersonFacts } from "./AdminResetDialog";

export function ResetEssDialog({ open, onClose, onSuccess, incident }: { open: boolean; onClose: () => void; onSuccess: () => void; incident: IncidentDTO }) {
  const prefilled = incident.affectedTicketNo ?? "";
  const [ticketNo, setTicketNo] = React.useState(prefilled);
  React.useEffect(() => { setTicketNo(prefilled); }, [prefilled, open]);
  const { data: person, error } = useSWR<UserSummaryDTO & { error?: string }>(ticketNo.length === 6 ? `/api/users/${ticketNo}` : null, jsonFetcher);
  const found = Boolean(person) && !person?.error;

  return (
    <AdminResetDialog
      open={open} onClose={onClose} onSuccess={onSuccess}
      title="ESS password reset" description="This is a sensitive action: enter your own password to confirm it."
      endpoint="/api/admin/change-ess-password" submitLabel="Reset password" passwordFirst={Boolean(prefilled)}
      body={() => ({ targetTicketNo: ticketNo.trim(), incidentId: incident.id })}
      canSubmit={ticketNo.length === 6 && found}
    >
      <Input label="Affected employee's ticket no." required maxLength={6} value={ticketNo} onChange={(e) => setTicketNo(e.target.value.trim())} disabled={Boolean(prefilled)} autoFocus={!prefilled} />
      {found && person && (
        <PersonFacts rows={[
          ["ESS user ID", person.ticketNo],
          ["Name", person.name],
          ["Designation", person.designation || "N/A"],
          ["Department", person.department?.name],
          ["Mobile no.", person.contactNo || "N/A"],
          ["Last security update", person.passwordLastChanged ? new Date(person.passwordLastChanged).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "N/A"],
        ]} />
      )}
      {(error || person?.error) && ticketNo.length === 6 && <Alert tone="warning">No employee with that ticket no. was found.</Alert>}
    </AdminResetDialog>
  );
}
