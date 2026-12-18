// Run: node --import ./lib/test-alias.mjs --test lib/first-reply-race.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { FIRST_REPLY_WINDOW_MS, firstReplyOf, firstReplyVerdict, isFirstReplyEntry, setAsideBy, setAsideNotice } from "./first-reply-race";
import { composeFirstReply } from "./field-report";

const NOW = new Date("2026-12-14T10:00:00Z");
const reply = composeFirstReply({ line: "Call received from A B, at now.", understood: "no", clarified: "caller", issue: "password locked", action: "reset it" });
const entry = (author: string, minutesAgo: number, comment = reply, action = "Action Taken") => ({ id: `e-${author}`, author, action, comment, timestamp: new Date(+NOW - minutesAgo * 60_000) });
const me = (name: string, designation: string | null) => ({ name, designation });

test("only the form's own text is a first reply", () => {
  assert.equal(isFirstReplyEntry(entry("X", 1)), true);
  assert.equal(isFirstReplyEntry(entry("X", 1, "Will visit at 3 pm")), false);
  assert.equal(isFirstReplyEntry(entry("X", 1, reply, "Report: Solved")), false);
  assert.equal(firstReplyOf([entry("Late", 1), entry("Early", 5), entry("Other", 3, "hello")])?.author, "Early");
});

test("a reply not marked as a first reply, or with no first reply there, is ordinary", () => {
  assert.equal(firstReplyVerdict({ marked: false, trail: [entry("J", 1)], sender: me("S", "General Manager"), holder: { designation: "S-10" }, now: NOW }).kind, "ordinary");
  assert.equal(firstReplyVerdict({ marked: true, trail: [], sender: me("S", "General Manager"), holder: { designation: null }, now: NOW }).kind, "ordinary");
});

test("a more senior sender replaces the junior's first reply", () => {
  const v = firstReplyVerdict({ marked: true, trail: [entry("J", 2)], sender: me("S", "General Manager"), holder: { designation: "Dy. Manager" }, now: NOW });
  assert.deepEqual(v, { kind: "replace", entryId: "e-J" });
});

test("an equal or more junior sender is refused, naming who replied first", () => {
  for (const [mine, theirs] of [["Dy. Manager", "General Manager"], ["Manager", "Manager"], ["S-10", "S-10"], [null, "S-3"]] as const) {
    const v = firstReplyVerdict({ marked: true, trail: [entry("Rana", 2)], sender: me("S", mine), holder: { designation: theirs }, now: NOW });
    assert.equal(v.kind, "refuse", `${mine} vs ${theirs}`);
    if (v.kind === "refuse") assert.match(v.message, /^Rana( Saha)?(, who is senior to you,)? has already replied to this incident/);
  }
});

test("after the window it is an ordinary comment, and the same person is never judged against themselves", () => {
  const late = firstReplyVerdict({ marked: true, trail: [entry("J", FIRST_REPLY_WINDOW_MS / 60_000 + 1)], sender: me("S", "General Manager"), holder: { designation: "S-1" }, now: NOW });
  assert.equal(late.kind, "ordinary");
  const same = firstReplyVerdict({ marked: true, trail: [entry("Same Person", 1)], sender: me("same person", "S-1"), holder: { designation: "S-1" }, now: NOW });
  assert.equal(same.kind, "ordinary");
});

test("the person whose first reply was not kept is told who replied, and whether that person is senior", () => {
  const theirs = { ...entry("Rana Saha", 1), authorDesignation: "General Manager" };
  // my reply is gone and somebody's stands: told
  const by = setAsideBy([theirs], "Junior Jay", reply);
  assert.deepEqual(by, { name: "Rana Saha", designation: "General Manager" });
  assert.match(setAsideNotice(by!, { designation: "Dy. Manager" }), /^Rana Saha, who is senior to you, has already replied to this incident, so your first reply was not kept\./);
  assert.match(setAsideNotice(by!, { designation: "General Manager" }), /^Rana Saha has already replied/);
  // my reply is there (even beside theirs), still on its way ("optimistic-"), or nothing was sent: not told
  assert.equal(setAsideBy([entry("Junior Jay", 1)], "junior jay", reply), null);
  assert.equal(setAsideBy([theirs, { ...entry("Junior Jay", 0), id: "optimistic-0.4" }], "Junior Jay", reply)?.name, "Rana Saha");
  assert.equal(setAsideBy([theirs], "Junior Jay", null), null);
  assert.equal(setAsideBy([], "Junior Jay", reply), null);
});
