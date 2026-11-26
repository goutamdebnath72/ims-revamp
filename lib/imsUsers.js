// lib/imsUsers.js
//
// IMS's own user record (role, department, contact details) by ticket number, with its department. Exports: findImsUser(ticketNo). Read by: lib/auth.js, lib/provisionEmployee.js and app/enter/route.js.

import prisma from "@/lib/prisma.js";

/** The employee's IMS row with the department, or null. */
export const findImsUser = (ticketNo) => prisma.user.findUnique({ where: { ticketNo }, include: { department: true } });
