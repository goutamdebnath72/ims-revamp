// lib/db/postgres/gateStore.ts
//
// Postgres CodeStore (dsp-shared/gateCodes) backed by TypeORM.
// Uses Postgres atomic UPDATE ... RETURNING ticket_no so two concurrent requests cannot redeem the same code.

import { DateTime } from "luxon";
import type { CodeStore } from "dsp-shared/gateCodes";
import { rowsOf } from "dsp-shared/queryRows";
import { newId } from "../transformers";
import type { ManagedDataSource } from "./dataSource";

export function createPostgresCodeStore(getDb: () => Promise<ManagedDataSource>): CodeStore {
  return {
    async insert({ codeHash, ticketNo, expiresAt, ip }) {
      const { dataSource, schema } = await getDb();
      await dataSource.query(
        `INSERT INTO ${schema}.gate_codes (id, code_hash, ticket_no, expires_at, ip, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [newId(), codeHash, ticketNo, expiresAt.toUTC().toJSDate(), ip, DateTime.utc().toJSDate()]
      );
    },

    async consume(codeHash, now) {
      const { dataSource, schema } = await getDb();
      const nowUtc = now.toUTC().toJSDate();
      // TypeORM answers an UPDATE ... RETURNING with [rows, count]; rowsOf() reads it either way (reading it as plain rows made every code "used or expired")
      const rows = rowsOf<{ ticket_no: string }>(await dataSource.query(
        `UPDATE ${schema}.gate_codes
            SET used_at = $2
          WHERE code_hash = $1
            AND used_at IS NULL
            AND expires_at > $2
          RETURNING ticket_no`,
        [codeHash, nowUtc]
      ));
      return rows[0]?.ticket_no ?? null;
    },

    async sweep(before) {
      const { dataSource, schema } = await getDb();
      await dataSource.query(
        `DELETE FROM ${schema}.gate_codes WHERE expires_at < $1`,
        [before.toUTC().toJSDate()]
      );
    },
  };
}
