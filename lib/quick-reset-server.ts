// lib/quick-reset-server.ts
//
// THE SERVER'S SIDE OF THE SHORT WAY FOR A PASSWORD RESET (the rules are lib/quick-reset.ts). Called by the two reset routes after the admin's own password is right and before the password is changed: a reset on a New incident writes the admin's first reply itself (the call line, the issue, the action) and makes the incident Processed, through the same update as the form, so the race rule between two admins (lib/first-reply-race.ts) decides here too. A reset on an incident that is no longer New needs nothing more.
import { DateTime } from "luxon";
import { getIncidentById, updateIncident } from "@/lib/incident-repo";
import { INCIDENT_STATUS } from "@/lib/constants";
import { callLine } from "@/lib/field-report";
import { FirstReplyRefused } from "@/lib/first-reply-race";
import { normalizeUpdateBody } from "@/lib/incident-flow";
import { quickResetKindOf, quickResetOf, quickResetReply, type QuickResetKind } from "@/lib/quick-reset";
import { SEARCH_ZONE } from "@/lib/search-rules";

type Admin = Parameters<typeof updateIncident>[2];

/** `ok`: the reset may go on. Otherwise the status and the sentence to answer with. */
export type BeforeResetVerdict = { ok: true } | { ok: false; status: number; error: string };

export async function firstReplyBeforeReset(a: { incidentId: string; kind: QuickResetKind; personName: string; admin: Admin }): Promise<BeforeResetVerdict> {
  const incident = await getIncidentById(a.incidentId);
  if (!incident) return { ok: false, status: 404, error: "Incident not found." };
  if (incident.status === INCIDENT_STATUS.RESOLVED || incident.status === INCIDENT_STATUS.CLOSED) {
    return { ok: false, status: 409, error: "Action failed: This incident has already been resolved or closed." };
  }
  if (incident.status !== INCIDENT_STATUS.NEW) return { ok: true };
  // a New incident: only the short way may reset it; the others need the first reply written with its steps
  const typeName = incident.incidentType?.name;
  if (quickResetKindOf(typeName) !== a.kind || quickResetOf({ status: incident.status, typeName, affectedTicketNo: incident.affectedTicketNo, affectedUserId: incident.affectedUserId, affectedUser: incident.affectedUser }) !== a.kind) {
    return { ok: false, status: 409, error: "Send your first reply first (with its steps): this incident is not a plain password reset for the caller." };
  }
  const line = callLine({ name: incident.requestor?.name, pax: incident.contactNo, areaPax: incident.areaPax, at: DateTime.now().setZone(SEARCH_ZONE).toFormat("ccc d LLL yyyy, h:mm a") });
  try {
    await updateIncident(a.incidentId, normalizeUpdateBody(INCIDENT_STATUS.NEW, { comment: quickResetReply({ line, kind: a.kind, name: a.personName }), firstReply: true }), a.admin);
  } catch (error) {
    if (error instanceof FirstReplyRefused) return { ok: false, status: 409, error: error.message };
    throw error;
  }
  return { ok: true };
}
