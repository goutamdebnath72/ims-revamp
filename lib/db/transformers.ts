// lib/db/transformers.ts
//
// Shared Oracle-portable TypeORM value transformers and ID generator.
// Keeps database columns strictly portable (smallint 0/1, JSON text lists, UTC dates, app-generated 36-char IDs)
// while presenting the exact JS types expected by IMS routes and UI components.

import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import type { ValueTransformer } from "typeorm";

/** Generates a 36-character UUID in application code (no DB-specific gen_random_uuid()). */
export function newId(): string {
  return randomUUID();
}

/** Converts UTC JS Date / ISO / SQL timestamps via Luxon so both Postgres and Oracle read/write UTC consistently. */
export const utcDateTransformer: ValueTransformer = {
  to(value: Date | string | null | undefined): Date | null {
    if (value === null || value === undefined) return null;
    if (value instanceof Date) {
      return DateTime.fromJSDate(value, { zone: "utc" }).toJSDate();
    }
    const parsed = DateTime.fromISO(String(value), { zone: "utc" });
    return parsed.isValid ? parsed.toJSDate() : new Date(value);
  },
  from(value: Date | string | null | undefined): Date | null {
    if (value === null || value === undefined) return null;
    if (value instanceof Date) {
      return DateTime.fromJSDate(value, { zone: "utc" }).toJSDate();
    }
    const str = String(value);
    const iso = DateTime.fromISO(str, { zone: "utc" });
    if (iso.isValid) return iso.toJSDate();
    const sql = DateTime.fromSQL(str, { zone: "utc" });
    if (sql.isValid) return sql.toJSDate();
    return new Date(str);
  },
};

/** Stores a required boolean as smallint (0 or 1) for Oracle compatibility. */
export const smallintBoolTransformer: ValueTransformer = {
  to(value: boolean | number | null | undefined): number {
    return value ? 1 : 0;
  },
  from(value: number | boolean | string | null | undefined): boolean {
    if (typeof value === "boolean") return value;
    return Number(value ?? 0) === 1;
  },
};

/** Stores a nullable boolean as nullable smallint (null, 0, or 1). */
export const nullableSmallintBoolTransformer: ValueTransformer = {
  to(value: boolean | number | null | undefined): number | null {
    if (value === null || value === undefined) return null;
    return value ? 1 : 0;
  },
  from(value: number | boolean | string | null | undefined): boolean | null {
    if (value === null || value === undefined) return null;
    if (typeof value === "boolean") return value;
    return Number(value) === 1;
  },
};

/** Stores a string[] list as JSON text (no Postgres array or jsonb column types). */
export const jsonTextArrayTransformer: ValueTransformer = {
  to(value: string[] | string | null | undefined): string {
    if (Array.isArray(value)) return JSON.stringify(value);
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? JSON.stringify(parsed) : "[]";
      } catch {
        return "[]";
      }
    }
    return "[]";
  },
  from(value: string[] | string | null | undefined): string[] {
    if (Array.isArray(value)) return value.map(String);
    if (typeof value === "string" && value.trim().length > 0) {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    }
    return [];
  },
};
