// lib/employeeDirectory.js
//
// THE EMPLOYEE'S INTRANET RECORD, read straight from the intranet's tables (IMS now lives in the SAME database, in its own schema `ims`; see docs/ims-patch/merge). One read-only query, no second connection:
// the person (public."user"), the department (public.departments) and the IMS role their department decides (ims.employee_role, which asks the four views of merge/02_role_views.sql).
// Exports: findIntranetEmployee(ticketNo) gives { id, name, ticketNo, password, email, designation, contactNo, sailPNo, departmentCode, departmentName, imsRole } or null.

import prisma from "@/lib/prisma.js";

export async function findIntranetEmployee(ticketNo) {
  const rows = await prisma.$queryRaw`
    SELECT u.id, u.name, u."ticketNo", u.password, u.email, u.designation, u."contactNo", u."sailPNo",
           d.code AS "departmentCode", d.name AS "departmentName", ims.employee_role(u."ticketNo") AS "imsRole"
      FROM public."user" u
      LEFT JOIN public.departments d ON d.id = u."departmentId"
     WHERE u."ticketNo" = ${ticketNo}
     LIMIT 1`;
  return rows[0] ?? null;
}
