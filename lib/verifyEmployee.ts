// lib/verifyEmployee.ts
//
// THE ONE PASSWORD CHECK of IMS (used by the sign-in page and by the intranet's IMS button, so they can never disagree). Decided by me on 2026-11-25:
//   - EVERY DSP employee, executive or not, signs in with the ticket number and password of the INTRANET (the same as ESS). Nobody who is not in the intranet can sign in (people who retired or moved away are gone from it);
//   - the IMS role comes from the employee's DEPARTMENT in the intranet (lib/syncEmployee.ts asks the four role views), never from a hand-kept list;
//   - Telecom and ETL staff are recognised the same way, by their department after sign-in; the old department sign-ins `telecom` and `etl` are RETIRED: refused, whatever the password;
//   - the two VENDORS (`network.amc`, `biometric.amc`; dsp-shared/outsideAccounts says which sign-ins) are the only exception: not DSP employees, one shared sign-in each for all of the vendor's staff, kept in their own table ims.vendor_accounts
//     (lib/vendorAccounts.ts) with a hashed password, checked NEVER against the intranet, even if the intranet ever held a row with that ticket; the answer says `viaIntranet: false`, so the intranet's button (app/api/gate/route.ts) never gives
//     such a sign-in a code. Their sign-in works on IMS's own sign-in page only (owner's strict rule);
//   - an unknown ticket costs as much time as a real check (a real bcrypt compare against a dummy hash), so the time does not tell which tickets exist.
// Nothing here talks to a database: the lookups and the comparison come in as `deps`, so every rule is tested alone (lib/verifyEmployee.test.mjs).
// Exports: DUMMY_HASH, verifyEmployee(input, deps). Read by: lib/auth.ts (sign-in page), app/api/gate/route.ts (the intranet's IMS button).

import type { IntranetEmployeeRecord } from "./db/employeeDirectoryPort";
import type { UserRow } from "./db/entities";
import type { VendorAccountCompat } from "./imsRepoTypeorm";

/** A real bcrypt hash of a throwaway text: checked when there is nothing to check against, so every answer takes the same time. */
export const DUMMY_HASH = "$2b$10$6vWm2FbJfnjUalrIohRO3.bb2s4OqKw/yZfTdrLc17JMbW6Xz3Htm";

export interface VerifyEmployeeDeps {
  findIntranetEmployee: (t: string) => Promise<IntranetEmployeeRecord | null>;
  findVendorAccount: (t: string) => Promise<VendorAccountCompat | null>;
  compare: (plain: string, hash: string) => Promise<boolean>;
  isOutsideAccount: (a: { ticketNo: string; role?: string | null }) => boolean;
  isRetiredLogin: (ticketNo: string) => boolean;
  syncEmployee: (intranetRow: IntranetEmployeeRecord) => Promise<UserRow | null>;
}

export type VerifyEmployeeResult =
  | { ok: true; user: VendorAccountCompat; viaIntranet: false; vendor: true }
  | { ok: true; user: UserRow; viaIntranet: true; vendor?: false }
  | { ok: false; reason: "wrong" | "not-registered" };

export async function verifyEmployee(
  input: { ticketNo: unknown; password: unknown },
  deps: VerifyEmployeeDeps
): Promise<VerifyEmployeeResult> {
  const ticketNo = String(input?.ticketNo ?? "").trim();
  const password = String(input?.password ?? "");
  if (!ticketNo || !password || ticketNo.length > 32 || password.length > 128) return { ok: false, reason: "wrong" };

  const wrong = async (): Promise<VerifyEmployeeResult> => {
    await deps.compare(password, DUMMY_HASH).catch(() => false);
    return { ok: false, reason: "wrong" };
  };

  if (deps.isRetiredLogin(ticketNo)) return wrong();

  // A vendor's sign-in id is never an employee's ticket: it is answered from the vendors' own table and never touches the intranet's.
  if (deps.isOutsideAccount({ ticketNo })) {
    const vendor = await deps.findVendorAccount(ticketNo);
    if (!vendor?.password_hash) return wrong();
    const match = await deps.compare(password, vendor.password_hash).catch(() => false);
    return match ? { ok: true, user: vendor, viaIntranet: false, vendor: true } : { ok: false, reason: "wrong" };
  }

  const intranet = await deps.findIntranetEmployee(ticketNo);

  if (!intranet?.password) return wrong();
  const match = await deps.compare(password, intranet.password).catch(() => false);
  if (!match) return { ok: false, reason: "wrong" };

  const user = await deps.syncEmployee(intranet);
  return user ? { ok: true, user, viaIntranet: true } : { ok: false, reason: "not-registered" };
}
