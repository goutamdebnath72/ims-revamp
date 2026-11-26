// lib/intranetDepartments.js
//
// THE DEPARTMENT LIST OF IMS'S SCREENS (the drop-down of the raise form, the filter of Search & Archive), read straight from the INTRANET's departments (owner, 2026-11-26: the intranet is the gold standard for departments; IMS keeps no list of its own).
// Exports: getIntranetDepartments() gives [{ id, code, name, section }] sorted by name, the shape the screens always had (section is kept as "N/A").

import prisma from "@/lib/prisma.js";

export async function getIntranetDepartments() {
  const rows = await prisma.$queryRaw`SELECT id, code, name FROM public.departments ORDER BY name ASC`;
  return rows.map((d) => ({ id: d.id, code: Number(d.code), name: d.name, section: "N/A" }));
}
