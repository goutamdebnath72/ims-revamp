// lib/syncEmployee.js
//
// KEEPS IMS'S RECORD OF AN EMPLOYEE IN STEP WITH THE INTRANET, at every sign-in (owner's decisions, 2026-11-25: every DSP employee has the same credentials in the intranet, ESS and IMS, and nobody is given an IMS role by hand: the department decides).
//   - no IMS record yet: one is created from the intranet's own row (name, ticket, designation, contact, P.No., e-mail, department) with the role the department decides (ims.employee_role: sys_admin, admin, telecom_user, etl, else standard);
//   - a record exists: its name, designation, contact, e-mail, department and ROLE are brought up to date when they differ (a transfer to another department changes the role at the next sign-in). The P.No. is never rewritten (it is unique).
// The password stored in a new record is a random one nobody knows: the real password is always the intranet's (lib/verifyEmployee.js), so the record's own password is never used.
// Exports: syncEmployee(intranetRow) gives the IMS row with its department.

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma.js";
import { findImsUser } from "@/lib/imsUsers";

export async function syncEmployee(row) {
  const ticketNo = String(row.ticketNo);

  // The department of the intranet's row, by its code (the intranet's department list is the gold standard: the name is corrected here whenever it differs); it is made in IMS's department list when that lacks the code, so the person always has one.
  let departmentId = null;
  if (row.departmentCode !== null && row.departmentCode !== undefined && Number.isInteger(Number(row.departmentCode))) {
    const code = Number(row.departmentCode);
    const name = String(row.departmentName ?? code);
    const dep = await prisma.department.upsert({ where: { code }, update: { name }, create: { code, name } }); // the name is the intranet's, always
    departmentId = dep.id;
  }

  const profile = {
    name: String(row.name ?? ticketNo),
    designation: row.designation ?? null,
    contactNo: row.contactNo ?? null,
    emailId: row.email ?? null,
    role: row.imsRole ?? "standard",
    departmentId,
  };

  const existing = await findImsUser(ticketNo);
  if (existing) {
    const changed = Object.fromEntries(Object.entries(profile).filter(([key, value]) => (existing[key] ?? null) !== (value ?? null)));
    if (Object.keys(changed).length === 0) return existing; // nothing to write at most sign-ins
    return prisma.user.update({ where: { ticketNo }, data: changed, include: { department: true } });
  }

  const data = { ...profile, ticketNo, password: await bcrypt.hash(randomBytes(24).toString("hex"), 10), sailPNo: row.sailPNo ?? null, essUserId: ticketNo };
  try {
    return await prisma.user.create({ data, include: { department: true } });
  } catch (error) {
    // Two sign-ins at the same moment: the other one made the record first.
    const again = await findImsUser(ticketNo);
    if (again) return again;
    // The P.No. already belongs to another IMS record: the person still gets in, without it.
    if (error?.code === "P2002") return prisma.user.create({ data: { ...data, sailPNo: null, essUserId: null }, include: { department: true } });
    throw error;
  }
}
