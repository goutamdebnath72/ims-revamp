import test from "node:test";
import assert from "node:assert/strict";
import { createLiveRole } from "./live-role";

const quiet = { onError: () => undefined };

test("an admin whose right was withdrawn is a standard employee on the very next read", async () => {
  let held = "admin";
  let t = 0;
  const live = createLiveRole(async () => held, { ...quiet, now: () => t });
  assert.equal(await live("340090", "admin"), "admin");
  held = "standard";
  t = 2001;
  assert.equal(await live("340090", "admin"), "standard");
});

test("a person just authorised needs no new sign-in", async () => {
  const live = createLiveRole(async () => "sys_admin", quiet);
  assert.equal(await live("412345", "standard"), "sys_admin");
});

test("requests made together share one question to the database, and the answer lives 2 seconds", async () => {
  let asked = 0;
  let t = 0;
  const live = createLiveRole(async () => { asked++; return "admin"; }, { ...quiet, now: () => t });
  await Promise.all([live("1", "admin"), live("1", "admin"), live("1", "admin")]);
  assert.equal(asked, 1);
  t = 1999;
  await live("1", "admin");
  assert.equal(asked, 1);
  t = 2000;
  await live("1", "admin");
  assert.equal(asked, 2);
});

test("the vendors' sign-ins and unknown roles are never re-read: the carried role stands", async () => {
  let asked = 0;
  const live = createLiveRole(async () => { asked++; return "standard"; }, quiet);
  assert.equal(await live("network.amc", "network_amc"), "network_amc");
  assert.equal(await live("biometric.amc", "biometric_amc"), "biometric_amc");
  assert.equal(await live("1", ""), "");
  assert.equal(await live("", "admin"), "admin");
  assert.equal(asked, 0);
});

test("when the database cannot answer, or answers nothing sensible, the carried role is kept and the next read asks again", async () => {
  let fail = true;
  let asked = 0;
  const live = createLiveRole(async () => { asked++; if (fail) throw new Error("down"); return "standard"; }, quiet);
  assert.equal(await live("1", "admin"), "admin");
  fail = false;
  assert.equal(await live("1", "admin"), "standard");
  assert.equal(asked, 2);
  const odd = createLiveRole(async () => "network_amc", quiet);
  assert.equal(await odd("2", "admin"), "admin");
  const none = createLiveRole(async () => null, quiet);
  assert.equal(await none("3", "admin"), "admin");
});
