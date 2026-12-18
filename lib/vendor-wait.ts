// lib/vendor-wait.ts
//
// WHEN THE ADMIN HAS REFERRED THE JOB TO THE NETWORK OR BIOMETRIC TEAM, THE ADMIN'S FORM IS OFF (my rule, 2026-12-18). Pure: no screen, no database.
//   From the audit entry "Referred to Vendor" the incident is with that team. I keep the admin's form (the box, Submit, the type and priority, Resolve, the referrals, every button) off, on the screen and on the server, until the team writes ANYTHING on the incident (a comment or a report). Then I open it again.
//   I find the team's entry by its author's role (authorRole on the entry, which I put there when the incident is loaded: lib/incident-repo-typeorm.ts), never by a guessed name.
//   It holds an admin who raised the incident himself as well: he referred it, so the team has the job.
//   A new round of work (the caller re-opens, or says "Not resolved") ends the wait: I do not let the old referral hold the admin in the new round.
//   Telecom and ETL are not here: a referral to them already changes the status (Pending Telecom Action / Pending ETL), which holds the form (lib/incident-view-rules.ts).
// Used by lib/incident-view-rules.ts (what I show) and lib/incident-access.ts (the server holds the form too). I test it in lib/vendor-wait.test.ts.
import { AUDIT_ACTIONS, INCIDENT_STATUS, RESOLUTION_ACTIONS, USER_ROLES } from "./constants";

/** The two vendor roles: whoever writes with one of these has answered the referral. */
export const VENDOR_ROLES: readonly string[] = [USER_ROLES.NETWORK_AMC, USER_ROLES.BIOMETRIC_AMC];

interface TrailLike { action: string; authorRole?: string | null }
export interface VendorWaitTarget { status: string; auditTrail?: readonly TrailLike[] | null }

/** The admin handed it to the Network or Biometric team and nobody from that team has written since. */
export function waitingForVendor(incident: VendorWaitTarget): boolean {
  if (incident.status !== INCIDENT_STATUS.PROCESSED) return false;
  const trail = incident.auditTrail ?? [];
  let at = -1;
  trail.forEach((e, i) => { if (e.action === AUDIT_ACTIONS.REFERRED_TO_VENDOR) at = i; });
  if (at < 0) return false;
  for (const e of trail.slice(at + 1)) {
    if (e.action === AUDIT_ACTIONS.REPORT_WITHDRAWN) continue; // a report the team took back is no word from the team
    if (e.authorRole && VENDOR_ROLES.includes(e.authorRole)) return false;
    if (e.action === RESOLUTION_ACTIONS.RE_OPEN || e.action === RESOLUTION_ACTIONS.NOT_RESOLVED) return false;
  }
  return true;
}

/** The one line I show above the held form. */
export const VENDOR_HOLD_NOTE = "You have referred this to the team. This form opens again when the team writes their comment.";
