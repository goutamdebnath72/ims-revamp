// lib/vendorAccounts.js
//
// THE TWO VENDORS' ACCOUNTS (owner, 2026-11-25): the network vendor (`network.amc`) and the biometric vendor (`biometric.amc`) are not DSP employees; each has ONE login id and ONE password for all of its staff, kept in the table ims.vendor_accounts
// (merge/03_vendor_accounts.sql) with the password as a bcrypt hash. Exports: findVendorAccount(loginId) gives { id, login_id, display_name, role, password_hash } for an ACTIVE account, or null.

import prisma from "@/lib/prisma.js";

export async function findVendorAccount(loginId) {
  const rows = await prisma.$queryRaw`
    SELECT id, login_id, display_name, role, password_hash
      FROM ims.vendor_accounts
     WHERE login_id = ${String(loginId).trim().toLowerCase()} AND active = true
     LIMIT 1`;
  return rows[0] ?? null;
}
