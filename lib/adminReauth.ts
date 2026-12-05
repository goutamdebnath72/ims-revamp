// lib/adminReauth.ts
//
// The password an admin types again before a sensitive action (the ESS and SAP password-reset routes) is checked against the INTRANET password, exactly as at sign-in (lib/verifyEmployee.ts).
// Before 2026-12-05 these routes compared it with `ims.users.password`; since IMS joined the intranet's single credential (2026-11-26) that column holds a random hash that nobody knows
// (lib/imsRepoTypeorm.ts, syncEmployee), so the comparison failed for every admin who first signed in after that day.
// Nothing here talks to a database: the lookup and the comparison come in as `deps`, so the rule is tested alone (lib/adminReauth.test.ts).
// Exports: verifyAdminPassword(ticketNo, password, deps?).

import bcrypt from "bcryptjs";
import type { IntranetEmployeeRecord } from "./db/employeeDirectoryPort";
import { DUMMY_HASH } from "./verifyEmployee";

export interface AdminReauthDeps {
  findIntranetEmployee: (ticketNo: string) => Promise<IntranetEmployeeRecord | null>;
  compare: (plain: string, hash: string) => Promise<boolean>;
}

const defaultDeps: AdminReauthDeps = {
  // Imported lazily so that the pure rule above can be tested without a database.
  findIntranetEmployee: async (ticketNo) => {
    const { findIntranetEmployee } = await import("./employeeDirectory");
    return findIntranetEmployee(ticketNo);
  },
  compare: (plain, hash) => bcrypt.compare(plain, hash),
};

export async function verifyAdminPassword(
  ticketNo: unknown,
  password: unknown,
  deps: AdminReauthDeps = defaultDeps
): Promise<boolean> {
  const ticket = String(ticketNo ?? "").trim();
  const plain = String(password ?? "");
  if (!ticket || !plain || ticket.length > 32 || plain.length > 128) return false;

  const employee = await deps.findIntranetEmployee(ticket);
  // An unknown person costs the same time as a real check.
  if (!employee?.password) {
    await deps.compare(plain, DUMMY_HASH).catch(() => false);
    return false;
  }
  return deps.compare(plain, employee.password).catch(() => false);
}
