// lib/db/employeeDirectoryPort.ts
//
// The replaceable "employee directory" interface (section 5 & 6 of docs/IMS_MODERNIZATION_PLAN.md).
// Sign-in and department/role lookups depend ONLY on this interface, so an installation on another
// database (e.g. Oracle) or directory source only swaps the adapter behind it.

export interface IntranetEmployeeRecord {
  id: string;
  name: string;
  ticketNo: string;
  password: string | null;
  email: string | null;
  designation: string | null;
  contactNo: string | null;
  sailPNo: string | null;
  departmentCode: number | null;
  departmentName: string | null;
  imsRole: string;
}

export interface IntranetDepartmentRecord {
  id: string;
  code: number;
  name: string;
  section: string;
}

/** A person as the directory has them RIGHT NOW (name, designation, department), for showing next to a name (dsp-shared/designation (src/designation.ts)). */
export interface DirectoryPerson {
  ticketNo: string;
  name: string;
  designation: string | null;
  departmentName: string | null;
}

export interface EmployeeDirectoryPort {
  findEmployee(ticketNo: string): Promise<IntranetEmployeeRecord | null>;
  listDepartments(): Promise<IntranetDepartmentRecord[]>;
  hasSailPNo?(sailPNo: string): Promise<boolean>;
  /** The IMS role the employee holds RIGHT NOW (the same rule as `imsRole` at sign-in), or null when the person is not in the directory. Read on every request, so a right that is withdrawn stops at once (lib/live-role.ts). */
  findImsRole?(ticketNo: string): Promise<string | null>;
  /** The admins and super admins by name, INCLUDING those whose right has been withdrawn: a withdrawn person stays what he was on the incidents he handled (lib/incident-handlers.ts). `names` are lower-cased. */
  /** The people with these ticket numbers as they are today, in one read (not one per person). A ticket that is not in the directory is simply missing from the answer. */
  listPeopleByTicket?(tickets: string[]): Promise<DirectoryPerson[]>;
  listCallTakersByName?(names: string[]): Promise<Array<{ name: string; role: string }>>;
}
