// lib/intranetDepartments.ts
//
// Intranet department list via the replaceable EmployeeDirectoryPort (lib/db/index.ts).

import { getEmployeeDirectory } from "@/lib/db";
import type { IntranetDepartmentRecord } from "@/lib/db/employeeDirectoryPort";

export function getIntranetDepartments(): Promise<IntranetDepartmentRecord[]> {
  return getEmployeeDirectory().listDepartments();
}
