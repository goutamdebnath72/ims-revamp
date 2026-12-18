// Run: TZ=Asia/Kolkata node --import ./lib/test-alias.mjs --test lib/db/postgres/dates.test.ts
// A Date written to a `timestamp without time zone` column must go out as UTC on every machine (see dataSource.ts), or an incident raised from an Indian laptop is stored 5 hours 30 minutes late.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import "./dataSource";

const require = createRequire(import.meta.url);
const { prepareValue } = require("pg/lib/utils") as { prepareValue: (v: unknown) => string };

test("a Date is sent to Postgres as UTC, whatever the time zone of the machine", () => {
  const at = new Date(Date.UTC(2026, 11, 18, 4, 41, 56, 706));
  assert.equal(prepareValue(at), "2026-12-18T04:41:56.706+00:00");
});
