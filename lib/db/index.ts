// lib/db/index.ts
//
// The replaceable database plug for IMS (section 10 of docs/IMS_MODERNIZATION_PLAN.md).
// Today wired to Postgres (lib/db/postgres/*); later an Oracle adapter plugs in here without touching repositories or routes.

import {
  getImsSchema,
  getPostgresDataSource,
  type ManagedDataSource,
} from "./postgres/dataSource";
import { createPostgresEmployeeDirectory } from "./postgres/intranetDirectory";
import { createPostgresCodeStore } from "./postgres/gateStore";
import { createPostgresPaxDirectory } from "./postgres/paxDirectory";
import { ensureRaiseDraftsTable } from "./postgres/draftStore";
import type { EmployeeDirectoryPort } from "./employeeDirectoryPort";
import type { PaxDirectoryPort } from "./paxDirectoryPort";
import type { CodeStore } from "dsp-shared/gateCodes";

export { getImsSchema, ensureRaiseDraftsTable };
export type { ManagedDataSource };

export function getDataSource(schema?: string): Promise<ManagedDataSource> {
  return getPostgresDataSource(schema);
}

export function getEmployeeDirectory(schema?: string): EmployeeDirectoryPort {
  return createPostgresEmployeeDirectory(() => getDataSource(schema));
}

export function getCodeStore(schema?: string): CodeStore {
  return createPostgresCodeStore(() => getDataSource(schema));
}

export function getPaxDirectory(schema?: string): PaxDirectoryPort {
  return createPostgresPaxDirectory(() => getDataSource(schema));
}
