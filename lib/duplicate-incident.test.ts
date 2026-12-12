// lib/duplicate-incident.ts: when a second submission is the same incident.
import test from "node:test";
import assert from "node:assert/strict";
import { DUPLICATE_WINDOW_MS, duplicateSince, isSameSubmission, submissionKey } from "./duplicate-incident";

const a = { incidentType: "NETWORK", jobTitle: "No network", description: "LAN is down in room 4", location: "ROOM 4", contactNo: "42046", priority: "High", affectedTicketNo: null };

test("the same submission, with other spaces or capitals, is the same incident", () => {
  assert.equal(isSameSubmission(a, { ...a, description: "  lan is DOWN   in room 4 " }), true);
  assert.equal(submissionKey(a), submissionKey({ ...a, affectedTicketNo: "" }));
});

test("any real difference makes it another incident", () => {
  for (const change of [{ incidentType: "PC & PERIPHERALS" }, { jobTitle: "Printer" }, { description: "LAN is down in room 5" }, { location: "ROOM 5" }, { contactNo: "42047" }, { priority: "Low" }, { affectedTicketNo: "222222" }]) {
    assert.equal(isSameSubmission(a, { ...a, ...change }), false, JSON.stringify(change));
  }
});

test("an earlier incident counts as the same one for 2 minutes", () => {
  const now = new Date("2026-12-12T10:00:00Z");
  assert.equal(now.getTime() - duplicateSince(now).getTime(), DUPLICATE_WINDOW_MS);
  assert.equal(DUPLICATE_WINDOW_MS, 120000);
});
