import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { createPostgresCodeStore } from "./gateStore";
import type { ManagedDataSource } from "./dataSource";

// TypeORM answers an UPDATE ... RETURNING on Postgres with [rows, affectedCount] (not the bare rows). The code store once read it as bare rows,
// so every one-time code of the intranet's IMS button looked "used or expired" and the new tab landed on IMS's own sign-in page.
const storeAnswering = (answer: unknown) =>
  createPostgresCodeStore(async () => ({ dataSource: { query: async () => answer }, schema: "ims", entities: {} }) as unknown as ManagedDataSource);

test("a code that matches is redeemed: the ticket comes out of TypeORM's [rows, count] answer", async () => {
  assert.equal(await storeAnswering([[{ ticket_no: "335426" }], 1]).consume("h", DateTime.now()), "335426");
});

test("a used, expired or unknown code gives null", async () => {
  assert.equal(await storeAnswering([[], 0]).consume("h", DateTime.now()), null);
});
