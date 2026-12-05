import test from "node:test";
import assert from "node:assert/strict";
import { verifyAdminPassword, type AdminReauthDeps } from "./adminReauth";
import type { IntranetEmployeeRecord } from "./db/employeeDirectoryPort";

function employee(password: string | null): IntranetEmployeeRecord {
  return {
    id: "u1",
    name: "A Admin",
    ticketNo: "412345",
    password,
    email: null,
    designation: null,
    contactNo: null,
    sailPNo: null,
    departmentCode: null,
    departmentName: null,
    imsRole: "admin",
  };
}

function deps(found: IntranetEmployeeRecord | null) {
  const compared: Array<[string, string]> = [];
  const d: AdminReauthDeps = {
    findIntranetEmployee: async () => found,
    compare: async (plain, hash) => {
      compared.push([plain, hash]);
      return hash === `hash(${plain})`;
    },
  };
  return { d, compared };
}

test("the admin's own intranet password is accepted, any other text is refused", async () => {
  const { d } = deps(employee("hash(s3cret)"));
  assert.equal(await verifyAdminPassword("412345", "s3cret", d), true);
  assert.equal(await verifyAdminPassword("412345", "wrong", d), false);
});

test("empty, oversized or missing input is refused without asking the intranet", async () => {
  let asked = 0;
  const d: AdminReauthDeps = {
    findIntranetEmployee: async () => {
      asked++;
      return null;
    },
    compare: async () => true,
  };
  assert.equal(await verifyAdminPassword("", "x", d), false);
  assert.equal(await verifyAdminPassword("412345", "", d), false);
  assert.equal(await verifyAdminPassword("4".repeat(33), "x", d), false);
  assert.equal(await verifyAdminPassword("412345", "p".repeat(129), d), false);
  assert.equal(await verifyAdminPassword(undefined, undefined, d), false);
  assert.equal(asked, 0);
});

test("a person unknown to the intranet (or with no password) is refused, and still costs one comparison", async () => {
  const none = deps(null);
  assert.equal(await verifyAdminPassword("412345", "x", none.d), false);
  assert.equal(none.compared.length, 1);

  const blank = deps(employee(null));
  assert.equal(await verifyAdminPassword("412345", "x", blank.d), false);
  assert.equal(blank.compared.length, 1);
});

test("an error inside the comparison is a refusal, not a crash", async () => {
  const d: AdminReauthDeps = {
    findIntranetEmployee: async () => employee("hash(x)"),
    compare: async () => {
      throw new Error("bad hash");
    },
  };
  assert.equal(await verifyAdminPassword("412345", "x", d), false);
});
