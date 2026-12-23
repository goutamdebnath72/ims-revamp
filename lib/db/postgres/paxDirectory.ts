// lib/db/postgres/paxDirectory.ts
//
// Postgres adapter for PaxDirectoryPort: reads the intranet's `public.pax_directory` (read-only door: sql/postgres/09_pax_directory_read.sql, column-level SELECT on exactly these three columns) and the list of withdrawn PAX rights (the intranet's sql 36, three columns).
import type { PaxDirectoryPort } from "../paxDirectoryPort";
import type { ManagedDataSource } from "./dataSource";

export function createPostgresPaxDirectory(getDb: () => Promise<ManagedDataSource>): PaxDirectoryPort {
  return {
    async listPax() {
      const { dataSource } = await getDb();
      const rows = (await dataSource.query(
        `SELECT dept_name AS "deptName", location, "number"::text AS "number" FROM public.pax_directory LIMIT 5000`
      )) as Array<{ deptName: string | null; location: string | null; number: string | null }>;
      return rows.map((r) => ({ deptName: String(r.deptName ?? "").trim(), location: String(r.location ?? "").trim(), number: String(r.number ?? "").trim() }));
    },
    async paxRightWithdrawn(ticketNo) {
      const { dataSource } = await getDb();
      const rows = (await dataSource.query(`SELECT 1 FROM public.facility_default_withdrawn WHERE facility = 'pax' AND ticket_no = $1 AND restored_at IS NULL LIMIT 1`, [String(ticketNo).trim()])) as unknown[];
      return rows.length > 0;
    },
  };
}
