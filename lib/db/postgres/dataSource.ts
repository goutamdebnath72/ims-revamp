// lib/db/postgres/dataSource.ts
//
// Postgres TypeORM DataSource factory and singleton cache.
// All Postgres-specific connection setup (such as parsing TIMESTAMP WITHOUT TIME ZONE as UTC in `pg`)
// stays inside lib/db/postgres/ so the rest of the application stays database-agnostic.

import "reflect-metadata";
import pg from "pg";
import { DateTime } from "luxon";
import { DataSource } from "typeorm";
import { createEntities, type ImsEntityBundle } from "../entities";

// Parse Postgres `timestamp without time zone` (OID 1114) as UTC rather than Node's local timezone,
// matching Prisma's behavior on both IST laptops and UTC Vercel servers.
pg.types.setTypeParser(1114, (val: string | null) => {
  if (val === null) return null;
  const dt = DateTime.fromSQL(val, { zone: "utc" });
  return dt.isValid ? dt.toJSDate() : new Date(val + "Z");
});

export interface ManagedDataSource {
  dataSource: DataSource;
  entities: ImsEntityBundle;
  schema: string;
}

const g = globalThis as typeof globalThis & {
  __imsTypeormCache?: Map<string, Promise<ManagedDataSource>>;
};

export function getImsSchema(): string {
  const raw = (process.env.IMS_DB_SCHEMA ?? "ims").trim();
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(raw)) {
    throw new Error(`Invalid IMS_DB_SCHEMA: "${raw}"`);
  }
  return raw;
}

export async function createPostgresDataSource(schema: string = getImsSchema()): Promise<ManagedDataSource> {
  const entities = createEntities(schema);
  const dataSource = new DataSource({
    type: "postgres",
    url: process.env.DATABASE_URL,
    schema,
    entities: entities.all,
    synchronize: false,
    logging: false,
  });
  await dataSource.initialize();
  return { dataSource, entities, schema };
}

export function getPostgresDataSource(schema: string = getImsSchema()): Promise<ManagedDataSource> {
  if (!g.__imsTypeormCache) {
    g.__imsTypeormCache = new Map();
  }
  const existing = g.__imsTypeormCache.get(schema);
  if (existing) return existing;

  const initPromise = createPostgresDataSource(schema).catch((err) => {
    g.__imsTypeormCache?.delete(schema);
    throw err;
  });
  g.__imsTypeormCache.set(schema, initPromise);
  return initPromise;
}
