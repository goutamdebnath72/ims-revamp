// lib/db/postgres/draftStore.ts
//
// Makes sure the schema-scoped `raise_drafts` table exists in Postgres.
// The supported way to create it is the numbered file sql/postgres/05_raise_drafts.sql, run by hand (IMS's own database sign-in is deliberately narrow and may not be allowed to create tables).
// So the table is looked up first, and DDL runs only when it is missing, as a convenience for development databases. Kept inside lib/db/postgres/ so Oracle-portable code never contains Postgres DDL.

import type { ManagedDataSource } from "./dataSource";

const initializedSchemas = new Set<string>();
const pendingInits = new Map<string, Promise<void>>();

async function tableExists(db: ManagedDataSource): Promise<boolean> {
  const rows = (await db.dataSource.query(`SELECT to_regclass($1) AS found`, [
    `${db.schema}.raise_drafts`,
  ])) as Array<{ found: string | null }>;
  return Boolean(rows[0]?.found);
}

export async function ensureRaiseDraftsTable(db: ManagedDataSource): Promise<void> {
  if (initializedSchemas.has(db.schema)) return;
  const inflight = pendingInits.get(db.schema);
  if (inflight) {
    await inflight;
    return;
  }

  const run = (async () => {
    if (!(await tableExists(db))) {
      try {
        await db.dataSource.query(
          `CREATE TABLE IF NOT EXISTS ${db.schema}.raise_drafts (
            id                 varchar(36) PRIMARY KEY,
            user_id            varchar(36) NOT NULL UNIQUE,
            ticket_no          varchar(32) NOT NULL,
            payload_json       text        NOT NULL,
            last_anchor        varchar(120),
            restart_jti        varchar(64),
            restart_expires_at timestamp,
            expires_at         timestamp   NOT NULL,
            updated_at         timestamp   NOT NULL,
            created_at         timestamp   NOT NULL
          )`
        );
        await db.dataSource.query(
          `CREATE INDEX IF NOT EXISTS idx_raise_drafts_expires_at ON ${db.schema}.raise_drafts (expires_at)`
        );
      } catch (err) {
        throw new Error(
          `Table ${db.schema}.raise_drafts is missing and could not be created by this sign-in. Run sql/postgres/05_raise_drafts.sql as the schema owner. (${
            err instanceof Error ? err.message : String(err)
          })`
        );
      }
    }
    initializedSchemas.add(db.schema);
  })().finally(() => {
    pendingInits.delete(db.schema);
  });

  pendingInits.set(db.schema, run);
  await run;
}
