// lib/quick-reset.ts
//
// THE SHORT WAY FOR A PASSWORD RESET (owner's rule, 2026-12-17). When the person raised a SAP or ESS password incident for themselves, the type and their own words already say what is needed, so the admin is not asked the steps of the first reply (what was understood, the action planned). The Reset button is there at once, and pressing it writes the first reply itself, in the same labelled form (lib/field-report.ts composeFirstReply), and the incident becomes Processed, in one step; the race rule between two admins (lib/first-reply-race.ts) still decides whose first reply stands.
// The full steps stay when: the incident was raised for another person (the caller may not own the password), the admin changed the type, the type is not one of the two, or the admin chose "Not clear? Ask the caller first" on the screen.
// Pure: no database. The server part is lib/quick-reset-server.ts. Tested by lib/quick-reset.test.ts.
import { INCIDENT_STATUS, INCIDENT_TYPES } from "./constants";
import { composeFirstReply } from "./field-report";

export type QuickResetKind = "ess" | "sap";

/** Which password reset a type name stands for (the same match the Reset buttons use), or null. */
export function quickResetKindOf(typeName: string | null | undefined): QuickResetKind | null {
  const t = String(typeName ?? "").trim().toLowerCase();
  if (t === INCIDENT_TYPES.ESS_PASSWORD.toLowerCase()) return "ess";
  return t.includes("sap password") ? "sap" : null;
}

export interface QuickResetFacts { status: string; typeName?: string | null; affectedTicketNo?: string | null; affectedUserId?: string | null; affectedUser?: unknown }

/** The short way is open: the incident is still New, it is a SAP or ESS password incident, and it was raised for the person themselves. */
export function quickResetOf(incident: QuickResetFacts): QuickResetKind | null {
  if (incident.status !== INCIDENT_STATUS.NEW) return null;
  if (incident.affectedTicketNo || incident.affectedUserId || incident.affectedUser) return null;
  return quickResetKindOf(incident.typeName);
}

const LABEL: Record<QuickResetKind, string> = { ess: "ESS", sap: "SAP" };

/** The first reply that a reset writes: the call line, the issue and the action, as the form would. SAP is not connected to this system, so its action says what really happens here. */
export function quickResetReply(a: { line: string; kind: QuickResetKind; name: string }): string {
  const what = LABEL[a.kind];
  return composeFirstReply({
    line: a.line,
    understood: "yes",
    clarified: null,
    issue: `${a.name} needs the ${what} password reset.`,
    action: a.kind === "sap" ? "SAP password reset recorded here; the default password is given to the caller." : "ESS password reset to the default password, from this incident.",
  });
}
