// lib/incident-flow.ts
//
// The one rule the incident route applies to an update BEFORE it reaches the repository (moved here from app/api/incidents/[id]/route.ts on 2026-12-02 so that it can be tested; the behaviour is unchanged):
//  - a referral to Telecom (a list of telecomTasks) hands the incident to the Telecom team, sets the status "Pending Telecom Action" and, if the admin wrote no comment, a default one;
//  - otherwise the first action on a New incident makes it Processed.
// Everything else (type and priority locks, audit lines, resolving, closing, re-opening) is in lib/incident-repo-typeorm.ts, updateIncident. Guarded by lib/incident-flow.test.mjs.
import { INCIDENT_STATUS, TEAMS } from "./constants";

export interface UpdateBodyInput {
  action?: string;
  status?: string;
  assignedTeam?: string;
  telecomTasks?: string[];
  etlTasks?: string[];
  newType?: string;
  newPriority?: string;
  rating?: number | string | null;
  comment?: string;
  closingReason?: string;
  entryId?: string;
  newComment?: string;
}

export function normalizeUpdateBody<T extends UpdateBodyInput>(existingStatus: string, body: T): T {
  const normalized = { ...body };
  const isTelecomReferral = Array.isArray(normalized.telecomTasks) && normalized.telecomTasks.length > 0;
  if (isTelecomReferral) {
    normalized.assignedTeam = TEAMS.TELECOM;
    normalized.status = INCIDENT_STATUS.PENDING_TELECOM_ACTION;
    if (!normalized.comment) normalized.comment = "Referred to Telecom.";
  } else if (existingStatus === INCIDENT_STATUS.NEW) {
    normalized.status = INCIDENT_STATUS.PROCESSED;
  }
  return normalized;
}
