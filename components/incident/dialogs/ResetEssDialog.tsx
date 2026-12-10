"use client";

// components/incident/dialogs/ResetEssDialog.tsx
// RESET AN ESS PASSWORD: the ticket number of the affected employee (filled in and fixed when the incident already names them), their details as found, and the admin's own password (AdminResetDialog). The reset itself is the server's (/api/admin/change-ess-password).
import * as React from "react";
import useSWR from "swr";
import { jsonFetcher } from "@/lib/fetcher";
import { Alert, TicketNoInput } from "@/components/ui";
import { isTicketNo } from "dsp-shared/ticketNo";
import type { IncidentDTO, UserSummaryDTO } from "@/lib/types";
import { AdminResetDialog, PersonFacts } from "./AdminResetDialog";
import { citName } from "dsp-shared/citName";

export function ResetEssDialog({ open, onClose, onSuccess, incident }: { open: boolean; onClose: () => void; onSuccess: () => void; incident: IncidentDTO }) {
  const prefilled = incident.affectedTicketNo ?? "";
  const [ticketNo, setTicketNo] = React.useState(prefilled);
  React.useEffect(() => { setTicketNo(prefilled); }, [prefilled, open]);
  const { data: person, error } = useSWR<UserSummaryDTO & { error?: string }>(isTicketNo(ticketNo) ? `/api/users/${ticketNo}` : null, jsonFetcher);
  const found = Boolean(person) && !person?.error;

  return (
    <AdminResetDialog
      open={open} onClose={onClose} onSuccess={onSuccess}
      title="ESS password reset" description="This is a sensitive action: enter your own password to confirm it."
      endpoint="/api/admin/change-ess-password" submitLabel="Reset password" passwordFirst={Boolean(prefilled)}
      body={() => ({ targetTicketNo: ticketNo.trim(), incidentId: incident.id })}
      canSubmit={isTicketNo(ticketNo) && found}
    >
      <TicketNoInput label="Affected employee's ticket no." required value={ticketNo} onChange={setTicketNo} disabled={Boolean(prefilled)} autoFocus={!prefilled} />
      {found && person && (
        <PersonFacts rows={[
          ["ESS user ID", person.ticketNo],
          ["Name", person.name],
          ["Designation", person.designation || "N/A"],
          ["Department", citName(person.department?.name)],
          ["Mobile no.", person.contactNo || "N/A"],
          ["Last security update", person.passwordLastChanged ? new Date(person.passwordLastChanged).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "N/A"],
        ]} />
      )}
      {(error || person?.error) && isTicketNo(ticketNo) && <Alert tone="warning">No employee with that ticket no. was found.</Alert>}
    </AdminResetDialog>
  );
}
