// lib/employeeDirectory.ts
//
// Intranet employee lookup via the replaceable EmployeeDirectoryPort (lib/db/index.ts).

import { getEmployeeDirectory } from "@/lib/db";
import type { IntranetEmployeeRecord } from "@/lib/db/employeeDirectoryPort";

export function findIntranetEmployee(ticketNo: string): Promise<IntranetEmployeeRecord | null> {
  return getEmployeeDirectory().findEmployee(ticketNo);
}

export async function hasIntranetSailPNo(sailPNo: string): Promise<boolean> {
  return Boolean(await getEmployeeDirectory().hasSailPNo?.(sailPNo));
}
