// lib/verifyEmployee.test.mjs
// Run: node --test lib/verifyEmployee.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { DUMMY_HASH, verifyEmployee } from "./verifyEmployee.ts";

// A fake "bcrypt": a hash is "h:" + the plain text, so the tests need no real hashing.
const compare = async (plain, hash) => hash === `h:${plain}`;
// the real rules live in dsp-shared/outsideAccounts; these stand-ins follow them for the names used here
const isOutsideAccount = ({ ticketNo, role }) => ["network.amc", "biometric.amc"].includes(ticketNo) || ticketNo.includes(".") || ["network_amc", "biometric_amc"].includes(role);
const isRetiredLogin = (t) => ["telecom", "etl"].includes(t.toLowerCase());
const make = ({ intranet = {}, vendors = {}, sync } = {}) => {
  const calls = { sync: [], intranetLookups: [] };
  return {
    calls,
    findIntranetEmployee: async (t) => { calls.intranetLookups.push(t); return intranet[t] ?? null; },
    findVendorAccount: async (t) => vendors[t.toLowerCase()] ?? null,
    compare,
    isOutsideAccount,
    isRetiredLogin,
    // by default the sync hands back an IMS record whose role is the department's
    syncEmployee: sync ?? (async (row) => { calls.sync.push(row.ticketNo); return { ticketNo: row.ticketNo, name: row.name, role: row.imsRole ?? "standard" }; }),
  };
};
const emp = (ticketNo, pw, imsRole) => ({ [ticketNo]: { ticketNo, name: "N" + ticketNo, password: `h:${pw}`, imsRole } });

test("an intranet employee with the right intranet password gets in, with the role their department decides", async () => {
  const deps = make({ intranet: emp("498301", "intranetPw", "sys_admin") });
  const r = await verifyEmployee({ ticketNo: "498301", password: "intranetPw" }, deps);
  assert.equal(r.ok, true); assert.equal(r.viaIntranet, true); assert.equal(r.user.role, "sys_admin");
  assert.deepEqual(deps.calls.sync, ["498301"]);
});
test("Telecom, ETL, non-executive and standard employees get their roles the same way", async () => {
  for (const role of ["telecom_user", "etl", "admin", "standard"]) {
    const r = await verifyEmployee({ ticketNo: "777777", password: "pw" }, make({ intranet: emp("777777", "pw", role) }));
    assert.equal(r.ok, true); assert.equal(r.user.role, role);
  }
});
test("a wrong password gets nothing and creates nothing", async () => {
  const deps = make({ intranet: emp("498301", "intranetPw", "sys_admin") });
  assert.deepEqual(await verifyEmployee({ ticketNo: "498301", password: "nope" }, deps), { ok: false, reason: "wrong" });
  assert.deepEqual(deps.calls.sync, []);
});
test("the OLD IMS password does not open IMS for an employee: only the intranet's password counts", async () => {
  const deps = make({ intranet: emp("498301", "intranetPw", "sys_admin") });
  assert.equal((await verifyEmployee({ ticketNo: "498301", password: "oldImsPw" }, deps)).ok, false);
});
test("somebody who is not in the intranet (retired, moved away) cannot sign in", async () => {
  assert.deepEqual(await verifyEmployee({ ticketNo: "497000", password: "anything" }, make()), { ok: false, reason: "wrong" });
});
test("the network vendor signs in from its own table, and is NOT via the intranet", async () => {
  const deps = make({ vendors: { "network.amc": { id: "v1", login_id: "network.amc", display_name: "Network AMC", role: "network_amc", password_hash: "h:vendorPw" } } });
  const r = await verifyEmployee({ ticketNo: "network.amc", password: "vendorPw" }, deps);
  assert.equal(r.ok, true); assert.equal(r.viaIntranet, false); assert.equal(r.vendor, true); assert.equal(r.user.role, "network_amc");
  assert.equal((await verifyEmployee({ ticketNo: "network.amc", password: "nope" }, deps)).ok, false);
  assert.equal((await verifyEmployee({ ticketNo: "Network.AMC", password: "vendorPw" }, deps)).ok, true);
});
test("a vendor sign-in NEVER touches the intranet: even a copy of the id in the intranet with another password does not open IMS", async () => {
  const deps = make({ intranet: emp("network.amc", "intranetCopy", "standard"), vendors: { "network.amc": { login_id: "network.amc", role: "network_amc", password_hash: "h:vendorPw" } } });
  assert.equal((await verifyEmployee({ ticketNo: "network.amc", password: "intranetCopy" }, deps)).ok, false);
  assert.equal((await verifyEmployee({ ticketNo: "network.amc", password: "vendorPw" }, deps)).ok, true);
  assert.deepEqual(deps.calls.intranetLookups, []);
  assert.deepEqual(deps.calls.sync, []);
});
test("a vendor that is not in the table (or switched off, so not found) cannot sign in", async () => {
  assert.deepEqual(await verifyEmployee({ ticketNo: "biometric.amc", password: "x" }, make()), { ok: false, reason: "wrong" });
});
test("the biometric vendor works the same way", async () => {
  const deps = make({ vendors: { "biometric.amc": { login_id: "biometric.amc", role: "biometric_amc", password_hash: "h:bioPw" } } });
  const r = await verifyEmployee({ ticketNo: "biometric.amc", password: "bioPw" }, deps);
  assert.equal(r.ok, true); assert.equal(r.user.role, "biometric_amc");
});
test("the retired sign-ins telecom and etl are refused with any password, in any case, even if an old record or an intranet row existed", async () => {
  const deps = make({ intranet: emp("telecom", "password", "standard"), vendors: { telecom: { password_hash: "h:password" } } });
  for (const t of ["telecom", "etl", "ETL", "Telecom"]) assert.deepEqual(await verifyEmployee({ ticketNo: t, password: "password" }, deps), { ok: false, reason: "wrong" });
});
test("an unknown ticket is simply wrong, and a hash is still compared (equal time)", async () => {
  let compared = 0;
  const deps = { ...make(), compare: async (p, h) => { compared++; assert.equal(h, DUMMY_HASH); return false; } };
  assert.deepEqual(await verifyEmployee({ ticketNo: "NOPE", password: "x" }, deps), { ok: false, reason: "wrong" });
  assert.equal(compared, 1);
});
test("an intranet row with no password never lets anybody in", async () => {
  const deps = make({ intranet: { "888888": { ticketNo: "888888", password: null } } });
  assert.equal((await verifyEmployee({ ticketNo: "888888", password: "x" }, deps)).ok, false);
});
test("empty, missing or huge input is wrong without asking any database", async () => {
  const boom = async () => { throw new Error("must not be called"); };
  const deps = { findIntranetEmployee: boom, findVendorAccount: boom, compare, isOutsideAccount, isRetiredLogin, syncEmployee: boom };
  for (const input of [{}, { ticketNo: "D1" }, { password: "x" }, { ticketNo: "  ", password: "x" }, { ticketNo: "x".repeat(40), password: "x" }, { ticketNo: "D1", password: "x".repeat(200) }, null])
    assert.deepEqual(await verifyEmployee(input, deps), { ok: false, reason: "wrong" });
});
test("the ticket is trimmed; a compare that throws counts as wrong", async () => {
  assert.equal((await verifyEmployee({ ticketNo: "  498301 ", password: "pw" }, make({ intranet: emp("498301", "pw", "admin") }))).ok, true);
  const deps = { ...make({ intranet: emp("498301", "pw", "admin") }), compare: async () => { throw new Error("bad hash"); } };
  assert.deepEqual(await verifyEmployee({ ticketNo: "498301", password: "pw" }, deps), { ok: false, reason: "wrong" });
});
test("when the sync gives nothing the answer is not-registered; when it throws, the error reaches the caller (the door says unavailable)", async () => {
  assert.deepEqual(await verifyEmployee({ ticketNo: "498301", password: "pw" }, make({ intranet: emp("498301", "pw", "admin"), sync: async () => null })), { ok: false, reason: "not-registered" });
  await assert.rejects(verifyEmployee({ ticketNo: "498301", password: "pw" }, make({ intranet: emp("498301", "pw", "admin"), sync: async () => { throw new Error("db down"); } })));
});
