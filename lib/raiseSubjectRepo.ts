// lib/raiseSubjectRepo.ts
//
// The database side of "who is this incident about" (rules: lib/raise-subject.ts): turns what the Raise form sent into the person's ticket number and CURRENT department code, read from the employee record, so nothing the browser claims about a department is trusted.
import { findImsUser } from "./imsUsers";
import { findUserById } from "./imsRepoTypeorm";
import { pickSubjectRef } from "./raise-subject";
import { isTicketNo } from "dsp-shared/ticketNo";

export interface ResolvedSubject {
  ticketNo: string;
  /** null when the record has no department */
  departmentCode: number | null;
  /** true when the incident is raised on behalf of somebody else */
  other: boolean;
  /** the id of the person's IMS user record (the incident's affected_user_id when raised on behalf); null when they have none yet, or when it is the person raising it */
  userId: string | null;
  /** "NAME (ORGANISATION)" of a caller who is not a DSP employee (lib/outside-caller.ts), which I keep as the incident's "Job from"; empty otherwise */
  callerLabel: string;
}

const codeOf = (u: { department?: { code?: unknown } | null } | null): number | null => {
  const n = Number(u?.department?.code);
  return Number.isFinite(n) ? n : null;
};

/** The person the incident is about, or null when the person an admin chose does not exist. The signed-in person's own department comes from their sign-in (as it always did). */
export async function resolveSubject(
  raiser: { ticketNo?: string | null; role?: string | null; departmentCode?: number | null },
  body: { incidentType?: unknown; affectedTicketNo?: unknown; affectedUserId?: unknown; callerName?: unknown; callerOrg?: unknown }
): Promise<ResolvedSubject | null> {
  const ref = pickSubjectRef(raiser, body);
  if (ref.kind === "self") return { ticketNo: String(raiser.ticketNo ?? ""), departmentCode: raiser.departmentCode ?? null, other: false, userId: null, callerLabel: "" };
  if (ref.kind === "caller") return { ticketNo: "", departmentCode: null, other: true, userId: null, callerLabel: ref.label };
  if (ref.kind === "ticket") {
    const found = await findImsUser(ref.ticketNo).catch(() => null);
    return { ticketNo: ref.ticketNo, departmentCode: codeOf(found), other: true, userId: found?.id ?? null, callerLabel: "" };
  }
  const byId = await findUserById(ref.id).catch(() => null);
  if (!byId) return null;
  const found = await findImsUser(byId.ticketNo).catch(() => null);
  return { ticketNo: byId.ticketNo, departmentCode: codeOf(found), other: true, userId: byId.id, callerLabel: "" };
}

/** The department of the person a lookup is about, for the Raise form's suggestions: the signed-in person (no ticket asked, or their own) from their sign-in, or the affected person from their record. Null when the ticket is not a proper one or the person has no department. */
export async function askedDepartment(
  signedIn: { ticketNo?: string | null; departmentCode?: number | null },
  askedTicket: string | null | undefined
): Promise<{ ticketNo: string; departmentCode: number | null } | null> {
  const own = String(signedIn.ticketNo ?? "");
  const asked = (askedTicket ?? "").trim();
  if (!asked || asked === own) return { ticketNo: own, departmentCode: signedIn.departmentCode ?? null };
  if (!isTicketNo(asked)) return null;
  return { ticketNo: asked, departmentCode: codeOf(await findImsUser(asked).catch(() => null)) };
}
