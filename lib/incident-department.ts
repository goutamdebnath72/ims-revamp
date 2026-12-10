// lib/incident-department.ts
//
// THE DEPARTMENT COLUMN OF THE RESULTS TABLE: the department of the person the incident is ABOUT, by the same rule the Raise form uses to fill its department box (lib/raise-department.ts, lib/raise-subject.ts): the person's ticket number leads to a department CODE in the employee record, and the code leads to the department. Never a name typed by anybody.
//   - raised for yourself: the requestor's department;
//   - raised on somebody's behalf: the affected person's department, not the one who raised it;
//   - raised about a colleague who has no IMS record (an ESS-password reset for somebody who never signed in): nothing is known, so nothing is shown (never the department of the person who raised it).
// The name comes out with C&IT written the one way the owner wants it everywhere (dsp-shared/citName). Pure, so tests can pin it.

import { citName } from "dsp-shared/citName";

interface Person { ticketNo?: string | null; department?: { name?: string | null } | null }
export interface DepartmentSource {
  requestor?: Person | null;
  affectedUser?: Person | null;
  affectedTicketNo?: string | null;
}

/** The department to show, or "" when it is not known. */
export function incidentDepartment(i: DepartmentSource): string {
  const subject = i.affectedUser ?? (i.affectedTicketNo && i.affectedTicketNo !== i.requestor?.ticketNo ? null : i.requestor);
  return citName(subject?.department?.name).trim();
}
