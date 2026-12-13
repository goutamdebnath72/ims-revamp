// lib/db/postgres/intranetDirectory.ts
//
// Postgres adapter for EmployeeDirectoryPort.
// Reads employee and department truth from the Intranet's `public."user"` and `public.departments`
// tables and evaluates the role via `<schema>.employee_role(ticket)`.

import type {
  DirectoryPerson,
  EmployeeDirectoryPort,
  IntranetDepartmentRecord,
  IntranetEmployeeRecord,
} from "../employeeDirectoryPort";
import type { ManagedDataSource } from "./dataSource";

export function createPostgresEmployeeDirectory(
  getDb: () => Promise<ManagedDataSource>
): EmployeeDirectoryPort {
  return {
    async findEmployee(ticketNo: string): Promise<IntranetEmployeeRecord | null> {
      const { dataSource, schema } = await getDb();
      const rows = (await dataSource.query(
        `SELECT u.id, u.name, u."ticketNo", u.password, u.email, u.designation, u."contactNo", u."sailPNo",
                d.code AS "departmentCode", d.name AS "departmentName", ${schema}.employee_role(u."ticketNo") AS "imsRole"
           FROM public."user" u
           LEFT JOIN public.departments d ON d.id = u."departmentId"
          WHERE u."ticketNo" = $1
          LIMIT 1`,
        [ticketNo]
      )) as IntranetEmployeeRecord[];
      return rows[0] ?? null;
    },

    async findImsRole(ticketNo: string): Promise<string | null> {
      const { dataSource, schema } = await getDb();
      const rows = (await dataSource.query(`SELECT ${schema}.employee_role($1) AS role`, [ticketNo])) as Array<{ role: string | null }>;
      return rows[0]?.role ?? null;
    },

    async listPeopleByTicket(tickets: string[]): Promise<DirectoryPerson[]> {
      const wanted = [...new Set(tickets.map((t) => String(t).trim()).filter(Boolean))];
      if (wanted.length === 0) return [];
      const { dataSource } = await getDb();
      return (await dataSource.query(
        `SELECT u."ticketNo" AS "ticketNo", u.name, u.designation, d.name AS "departmentName"
           FROM public."user" u
           LEFT JOIN public.departments d ON d.id = u."departmentId"
          WHERE u."ticketNo" = ANY($1)`,
        [wanted]
      )) as DirectoryPerson[];
    },

    async listCallTakersByName(names: string[]): Promise<Array<{ name: string; role: string }>> {
      if (names.length === 0) return [];
      const { dataSource, schema } = await getDb();
      try {
        const rows = (await dataSource.query(
          `SELECT LOWER(TRIM(full_name)) AS name, ims_role AS role FROM ${schema}.cit_roster WHERE LOWER(TRIM(full_name)) = ANY($1)`,
          [names]
        )) as Array<{ name: string; role: string }>;
        return rows;
      } catch (err) {
        // the roster table is not there (an older database): the people table alone decides, as before
        const code = (err as { code?: string; driverError?: { code?: string } })?.code ?? (err as { driverError?: { code?: string } })?.driverError?.code;
        if (code === "42P01" || code === "42501") return [];
        throw err;
      }
    },

    async listDepartments(): Promise<IntranetDepartmentRecord[]> {
      const { dataSource } = await getDb();
      const rows = (await dataSource.query(
        `SELECT id, code, name FROM public.departments ORDER BY name ASC`
      )) as Array<{ id: string; code: number | string; name: string }>;
      return rows.map((d) => ({
        id: d.id,
        code: Number(d.code),
        name: d.name,
        section: "N/A",
      }));
    },

    async hasSailPNo(sailPNo: string): Promise<boolean> {
      const normalized = String(sailPNo ?? "").trim();
      if (!normalized) return false;
      const { dataSource, schema } = await getDb();
      try {
        const rows = (await dataSource.query(
          `SELECT 1 FROM ${schema}.v_all_sail_pno WHERE sail_p_no_lower = LOWER($1) LIMIT 1`,
          [normalized]
        )) as unknown[];
        return rows.length > 0;
      } catch (err) {
        const code = (err as { code?: string; driverError?: { code?: string } })?.code ??
          (err as { driverError?: { code?: string } })?.driverError?.code;
        if (code !== "42P01" && code !== "42501") {
          throw err;
        }
        const rows = (await dataSource.query(
          `SELECT 1 FROM public."user" WHERE LOWER("sailPNo") = LOWER($1) LIMIT 1`,
          [normalized]
        )) as unknown[];
        return rows.length > 0;
      }
    },
  };
}
