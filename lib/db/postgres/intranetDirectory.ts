// lib/db/postgres/intranetDirectory.ts
//
// Postgres adapter for EmployeeDirectoryPort.
// Reads employee and department truth from the Intranet's `public."user"` and `public.departments`
// tables and evaluates the role via `<schema>.employee_role(ticket)`.

import type {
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
  };
}
