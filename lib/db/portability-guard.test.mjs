// lib/db/portability-guard.test.mjs
//
// Guard test required by section 6 of docs/IMS_MODERNIZATION_PLAN.md:
// Fails if Postgres-only syntax leaks outside lib/db/postgres/, or if any TypeORM entity
// violates the Oracle portability rules (identifiers <= 30 chars, snake_case, no boolean/array/jsonb columns,
// no Oracle reserved words as column/table names).

import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { createEntities } from "./entities.ts";

const ROOT = join(import.meta.dirname, "..", "..");

const PORTABLE_DATA_FILES = [
  "lib/db/entities.ts",
  "lib/db/transformers.ts",
  "lib/db/employeeDirectoryPort.ts",
  "lib/db/index.ts",
  "lib/incident-repo-typeorm.ts",
  "lib/imsRepoTypeorm.ts",
  "lib/raiseDraftRepo.ts",
  "lib/locationMemoryRepo.ts",
  "lib/locationPaxRepo.ts",
  "lib/paxDirectoryRepo.ts",
  "lib/paxAnomalyRepo.ts",
  "lib/incidentImageRepo.ts",
];

const FORBIDDEN_POSTGRES_PATTERNS = [
  { name: "ILIKE", regex: /\bILIKE\b/i },
  { name: "~~*", regex: /~~\*/ },
  { name: "jsonb", regex: /\bjsonb\b/i },
  { name: "Postgres cast (::)", regex: /::(?:text|timestamptz|timestamp|int|integer|bool|boolean|jsonb)/i },
  { name: "gen_random_uuid", regex: /\bgen_random_uuid\b/i },
  { name: "public. schema prefix", regex: /\bpublic\./ },
  { name: "RETURNING clause", regex: /\bRETURNING\b/ },
  { name: "raw query ($queryRaw/$executeRaw/.query())", regex: /(?:\$queryRaw|\$executeRaw|\.query\s*\()/ },
];

const ORACLE_RESERVED = new Set([
  "timestamp",
  "comment",
  "user",
  "date",
  "number",
  "level",
  "size",
  "order",
  "group",
  "select",
  "from",
  "where",
  "table",
  "index",
  "uid",
  "rowid",
  "session",
]);

const SNAKE_CASE = /^[a-z][a-z0-9_]*$/;

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/(["'`])(?:\\.|(?!\1).)*\1|\/\/.*$/gm, (m, q) => (q ? m : ""));
}

test("no Postgres-only SQL or syntax appears in the portable data layer outside lib/db/postgres/", () => {
  const violations = [];
  for (const relPath of PORTABLE_DATA_FILES) {
    const src = stripComments(readFileSync(join(ROOT, relPath), "utf8"));
    for (const rule of FORBIDDEN_POSTGRES_PATTERNS) {
      if (rule.regex.test(src)) {
        violations.push(`${relPath}: forbidden ${rule.name}`);
      }
    }
  }
  assert.deepEqual(violations, [], violations.join("\n"));
});

test("all TypeORM entity tables, columns, and indexes follow Oracle portability rules", () => {
  const bundle = createEntities();
  const issues = [];

  for (const schema of bundle.all) {
    const opts = schema.options;
    const table = opts.tableName ?? "";
    if (!SNAKE_CASE.test(table) || table.length > 30 || ORACLE_RESERVED.has(table)) {
      issues.push(`invalid tableName "${table}"`);
    }

    for (const [propName, col] of Object.entries(opts.columns ?? {})) {
      const colName = col.name ?? propName;
      if (!SNAKE_CASE.test(colName)) {
        issues.push(`${table}.${colName}: not snake_case`);
      }
      if (colName.length > 30) {
        issues.push(`${table}.${colName}: length ${colName.length} > 30`);
      }
      if (ORACLE_RESERVED.has(colName)) {
        issues.push(`${table}.${colName}: Oracle reserved word`);
      }
      if (col.type === "boolean" || col.type === "bool") {
        issues.push(`${table}.${colName}: boolean column not allowed (use smallint 0/1)`);
      }
      if (col.type === "jsonb" || col.type === "json" || col.array) {
        issues.push(`${table}.${colName}: array/json column not allowed (use JSON text)`);
      }
    }

    for (const idx of opts.indices ?? []) {
      const idxName = idx.name ?? "";
      if (!SNAKE_CASE.test(idxName) || idxName.length > 30) {
        issues.push(`${table} index "${idxName}": must be snake_case and <= 30 chars`);
      }
    }
  }

  assert.deepEqual(issues, [], issues.join("\n"));
});

test("no Prisma client or Prisma repository remains in application code", () => {
  const scanDirs = ["app", "lib", "components", "context", "utils", "hooks"];
  const prismaRefs = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else if (/\.(?:js|jsx|ts|tsx|mjs)$/.test(entry)) {
        const rel = relative(ROOT, full);
        if (rel === "lib/db/portability-guard.test.mjs") continue;
        const src = stripComments(readFileSync(full, "utf8"));
        if (/@prisma\/client|lib\/prisma|incident-repo-prisma|prismaCodeStore/.test(src)) {
          prismaRefs.push(rel);
        }
      }
    }
  };
  for (const d of scanDirs) walk(join(ROOT, d));
  assert.deepEqual(prismaRefs, [], "Remaining Prisma references: " + prismaRefs.join(", "));
});
