// lib/raise-pax-listed.test.ts
// Run: node --import ./lib/test-alias.mjs --test lib/raise-pax-listed.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { askListedTick, paxIsListed } from "./raise-pax-listed";

const offered = ["42046"];

test("the tick is asked only for a typed department PAX, with a place, that is not already on offer", () => {
  assert.equal(askListedTick(false, "42099", "BLAST FURNACE", offered), true);
  assert.equal(askListedTick(false, "42046", "BLAST FURNACE", offered), false, "already offered: nothing to vouch for");
  assert.equal(askListedTick(true, "42099", "BLAST FURNACE", offered), false, "an executive gives a CUG");
  assert.equal(askListedTick(false, "9434791234", "BLAST FURNACE", offered), false, "a CUG is not a PAX");
  assert.equal(askListedTick(false, "4209", "BLAST FURNACE", offered), false, "not yet a PAX");
  assert.equal(askListedTick(false, "42099", "  ", offered), false, "no place, nothing to list it under");
});

test("a number is recorded as listed when it was on offer, or when the tick was given for exactly this number", () => {
  assert.equal(paxIsListed(false, "42046", "BF", offered, ""), true);
  assert.equal(paxIsListed(false, "42099", "BF", offered, "42099"), true);
  assert.equal(paxIsListed(false, "42099", "BF", offered, ""), false, "typed, not vouched for");
  assert.equal(paxIsListed(false, "42098", "BF", offered, "42099"), false, "the number changed after the tick");
  assert.equal(paxIsListed(true, "42046", "BF", offered, "42046"), false);
  assert.equal(paxIsListed(false, "42099", "", offered, "42099"), false);
});
