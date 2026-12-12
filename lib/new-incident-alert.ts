// lib/new-incident-alert.ts
//
// WHICH NEW INCIDENTS MAKE AN ADMIN'S PORTAL RING. The owner's rule: when a new incident appears on a logged-in portal, an admin hears it for a general incident and a super-admin for a system incident (SAP and the like). Nobody else is alerted.
// The portal asks the server for the latest incidents every few seconds (components/NewIncidentAlert.tsx); this file only decides, from two successive answers, what is new and for whom. Pure, so tests can pin it (lib/new-incident-alert.test.ts).
//   - The first answer is only a baseline: what is already on the screen when the page opens does not ring.
//   - Only an incident that is still "New" rings: one that another admin already picked up between two asks is not announced. The exception is a general incident an admin has just REFERRED to the SP Admin (lib/sp-admin-referral.ts): it rings the super-admin once, as a referral.
//   - A person is not alerted about an incident they raised themselves (they just pressed Submit; the raise page confirms that already).
// Why it is NOT built on the dashboard's list (it was until 2026-12-11): that list follows the dashboard's own filters (shift, dates, General/System). An admin who stayed signed in past a shift change or midnight, or a super-admin whose dashboard sat on "General", never heard a system incident.
import { USER_ROLES } from "./constants";
import { isSystemIncident } from "./incident-helpers";
import { isReferredToSpAdmin } from "./sp-admin-referral";
import type { IncidentDTO } from "./types";

export interface AlertViewer { id?: string | null; ticketNo?: string | null; role?: string | null }

/** Does this role hear this incident? An admin hears general incidents, a super-admin system incidents (and the general ones an admin refers to the SP Admin: lib/sp-admin-referral.ts). */
export function hearsIncident(role: string | null | undefined, incident: IncidentDTO): boolean {
  const system = isSystemIncident(incident);
  if (role === USER_ROLES.ADMIN) return !system;
  if (role === USER_ROLES.SYS_ADMIN) return system || isReferredToSpAdmin(incident);
  return false;
}

/** A referral rings once, on its own key, even for an incident that was seen (and rang) when it was new. */
const keyOf = (incident: IncidentDTO): string => (isReferredToSpAdmin(incident) ? `${incident.id}#sp-admin` : incident.id);

const raisedBy = (incident: IncidentDTO, viewer: AlertViewer): boolean =>
  Boolean(
    (viewer.id && incident.requestorId === viewer.id) ||
      (viewer.ticketNo && incident.requestor?.ticketNo && String(incident.requestor.ticketNo) === String(viewer.ticketNo)),
  );

export interface AlertStep {
  /** the incidents to announce now, oldest first */
  announce: IncidentDTO[];
  /** every id seen so far: hand it back with the next answer */
  seen: Set<string>;
}

/** `seen` is null for the first answer (the baseline). */
export function nextAlerts(seen: ReadonlySet<string> | null, incidents: readonly IncidentDTO[], viewer: AlertViewer): AlertStep {
  const all = new Set<string>(seen ?? []);
  const announce: IncidentDTO[] = [];
  for (const incident of incidents) {
    const key = keyOf(incident);
    if (all.has(key)) continue;
    all.add(key);
    if (seen === null) continue;
    // a new incident rings while it is New; a referral to the SP Admin rings at once (the incident is Processed by then)
    if (incident.status !== "New" && !(viewer.role === USER_ROLES.SYS_ADMIN && key !== incident.id && incident.status === "Processed")) continue;
    if (!hearsIncident(viewer.role, incident)) continue;
    if (raisedBy(incident, viewer)) continue;
    announce.push(incident);
  }
  announce.sort((a, b) => new Date(a.reportedOn).getTime() - new Date(b.reportedOn).getTime());
  return { announce, seen: all };
}

/** The category the alert asks for: an admin's is "general" (the server forces it anyway); the super-admin's is "all", because the incidents an admin refers to the SP Admin are general ones. */
export const alertCategory = (role: string | null | undefined): "all" | "general" => (role === USER_ROLES.SYS_ADMIN ? "all" : "general");

/** How far back the alert looks (hours). Wide enough that a long-open page never misses a day change, short enough to stay light. */
export const ALERT_WINDOW_HOURS = 36;
export const ALERT_POLL_MS = 15000;
