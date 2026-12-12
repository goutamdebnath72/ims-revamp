import test from "node:test";
import assert from "node:assert/strict";
import { claimRestartPass, type RestartPassRow, type RestartPassStore } from "./restartPassClaim";
import { hasOwnWork, isResumableDraft, isResumableDraftJson } from "./raiseDraftRules";

const NOW = new Date("2026-12-05T10:00:00Z");
const minutes = (n: number) => new Date(NOW.getTime() + n * 60_000);

/** An in-memory stand-in for the table: burnIfJti behaves like the conditional UPDATE (check and change in one step). */
function fakeStore(row: RestartPassRow | null) {
  const store: RestartPassStore & { row: RestartPassRow | null } = {
    row,
    findByUser: async () => (store.row ? { ...store.row } : null),
    burnIfJti: async (id, jti) => {
      if (!store.row || store.row.id !== id || store.row.restartJti !== jti) return 0;
      store.row.restartJti = null;
      store.row.restartExpiresAt = null;
      return 1;
    },
  };
  return store;
}

const armed = (over: Partial<RestartPassRow> = {}): RestartPassRow => ({
  id: "r1",
  restartJti: "jti-1",
  restartExpiresAt: minutes(15),
  expiresAt: minutes(200),
  ...over,
});

test("a valid pass is accepted once, and never again", async () => {
  const store = fakeStore(armed());
  assert.equal(await claimRestartPass(store, "u1", "jti-1", NOW), true);
  assert.equal(await claimRestartPass(store, "u1", "jti-1", NOW), false);
});

test("two requests with the same pass at the same moment: exactly one wins", async () => {
  const store = fakeStore(armed());
  const results = await Promise.all([
    claimRestartPass(store, "u1", "jti-1", NOW),
    claimRestartPass(store, "u1", "jti-1", NOW),
    claimRestartPass(store, "u1", "jti-1", NOW),
  ]);
  assert.equal(results.filter(Boolean).length, 1);
});

test("a pass that is not the one on record is refused and does not burn the current pass", async () => {
  const store = fakeStore(armed());
  assert.equal(await claimRestartPass(store, "u1", "older-jti", NOW), false);
  assert.equal(store.row?.restartJti, "jti-1");
  assert.equal(await claimRestartPass(store, "u1", "jti-1", NOW), true);
});

test("an expired pass, an expired draft, no draft or empty input are refused", async () => {
  assert.equal(await claimRestartPass(fakeStore(armed({ restartExpiresAt: minutes(-1) })), "u1", "jti-1", NOW), false);
  assert.equal(await claimRestartPass(fakeStore(armed({ expiresAt: minutes(-1) })), "u1", "jti-1", NOW), false);
  assert.equal(await claimRestartPass(fakeStore(armed({ restartExpiresAt: null })), "u1", "jti-1", NOW), false);
  assert.equal(await claimRestartPass(fakeStore(null), "u1", "jti-1", NOW), false);
  assert.equal(await claimRestartPass(fakeStore(armed()), "", "jti-1", NOW), false);
  assert.equal(await claimRestartPass(fakeStore(armed()), "u1", "", NOW), false);
});

test("a draft is resumable once an incident type is chosen, not for stray text", () => {
  assert.equal(isResumableDraft({ formData: { incidentType: "NETWORK" } }), true);
  assert.equal(isResumableDraft({ formData: { incidentType: "  ", jobTitle: "x" } }), false);
  assert.equal(isResumableDraft({ formData: { jobTitle: "x", description: "y" } }), false);
  assert.equal(isResumableDraft({}), false);
  assert.equal(isResumableDraft(null), false);
  assert.equal(isResumableDraft("NETWORK"), false);
  assert.equal(isResumableDraftJson('{"formData":{"incidentType":"SAP CONNECTIVITY"}}'), true);
  assert.equal(isResumableDraftJson("not json"), false);
});

// What the page fills by itself is not the person's work (a visit with nothing chosen must not become a draft).
test("hasOwnWork: only the page's own fill (department, place, CUG, default priority) is no work", () => {
  const filled = { incidentType: "", jobTitle: "", description: "", areaPax: "", affectedTicketNo: "", priority: "Medium", department: "d1", location: "BF", contactNumber: "9434791234" };
  assert.equal(hasOwnWork({ formData: filled, affectedTicketNoInput: "" }), false);
  assert.equal(hasOwnWork(null), false);
  assert.equal(hasOwnWork({}), false);
});

test("hasOwnWork: each thing the person chooses or types is work", () => {
  const base = { incidentType: "", jobTitle: "", description: "", areaPax: "", affectedTicketNo: "", priority: "Medium" };
  for (const own of [{ incidentType: "t1" }, { jobTitle: "x" }, { description: "x" }, { areaPax: "41234" }, { affectedTicketNo: "498301" }, { priority: "High" }, { priority: "Low" }]) {
    assert.equal(hasOwnWork({ formData: { ...base, ...own } }), true, JSON.stringify(own));
  }
  assert.equal(hasOwnWork({ formData: base, affectedTicketNoInput: "4983" }), true);
  assert.equal(hasOwnWork({ formData: { ...base, jobTitle: "   " }, affectedTicketNoInput: "  " }), false);
});
