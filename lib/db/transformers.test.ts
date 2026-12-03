// lib/db/transformers.test.ts
//
// Unit tests for Oracle-portable TypeORM value transformers and ID generation.

import test from "node:test";
import assert from "node:assert/strict";
import {
  jsonTextArrayTransformer,
  newId,
  nullableSmallintBoolTransformer,
  smallintBoolTransformer,
  utcDateTransformer,
} from "./transformers";

test("newId generates 36-char UUID strings", () => {
  const id1 = newId();
  const id2 = newId();
  assert.equal(id1.length, 36);
  assert.notEqual(id1, id2);
});

test("smallintBoolTransformer and nullableSmallintBoolTransformer map 0/1/null cleanly", () => {
  assert.equal(smallintBoolTransformer.to(true), 1);
  assert.equal(smallintBoolTransformer.to(false), 0);
  assert.equal(smallintBoolTransformer.from(1), true);
  assert.equal(smallintBoolTransformer.from(0), false);

  assert.equal(nullableSmallintBoolTransformer.to(null), null);
  assert.equal(nullableSmallintBoolTransformer.to(true), 1);
  assert.equal(nullableSmallintBoolTransformer.to(false), 0);
  assert.equal(nullableSmallintBoolTransformer.from(null), null);
  assert.equal(nullableSmallintBoolTransformer.from(1), true);
  assert.equal(nullableSmallintBoolTransformer.from(0), false);
});

test("jsonTextArrayTransformer serializes arrays to JSON text and parses back safely", () => {
  const encoded = jsonTextArrayTransformer.to(["Check port", "Replace patch cord"]);
  assert.equal(encoded, '["Check port","Replace patch cord"]');
  assert.deepEqual(jsonTextArrayTransformer.from(encoded), ["Check port", "Replace patch cord"]);
  assert.deepEqual(jsonTextArrayTransformer.from(null), []);
  assert.deepEqual(jsonTextArrayTransformer.from("not-json"), []);
  assert.equal(jsonTextArrayTransformer.to(null), "[]");
});

test("utcDateTransformer treats SQL timestamps without offset as UTC", () => {
  const d = utcDateTransformer.from("2025-09-25 19:44:01") as Date;
  assert.equal(d.toISOString(), "2025-09-25T19:44:01.000Z");
  const roundTrip = utcDateTransformer.to(d) as Date;
  assert.equal(roundTrip.toISOString(), "2025-09-25T19:44:01.000Z");
  assert.equal(utcDateTransformer.from(null), null);
});
