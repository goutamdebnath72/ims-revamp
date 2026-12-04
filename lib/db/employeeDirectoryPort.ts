// lib/db/employeeDirectoryPort.ts
//
// The replaceable "employee directory" interface (section 5 & 6 of IMS_MODERNIZATION_PLAN.md).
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

export interface EmployeeDirectoryPort {
  findEmployee(ticketNo: string): Promise<IntranetEmployeeRecord | null>;
  listDepartments(): Promise<IntranetDepartmentRecord[]>;
  hasSailPNo?(sailPNo: string): Promise<boolean>;
}
