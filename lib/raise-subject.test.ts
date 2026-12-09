// lib/raise-subject.test.ts
// Who an incident is about (lib/raise-subject.ts): yourself, or the affected person, never a mixture.
import test from "node:test";
import assert from "node:assert/strict";
import { whoIsItAbout, pickSubjectRef } from "./raise-subject";

const ME = { ticketNo: "400001", name: "Me", code: 98540, contactNo: "9434791234" };
const THEM = { ticketNo: "222222", name: "Them", code: 12345, contactNo: "9434790000" };

test("for yourself everything is your own", () => {
  const s = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: false, otherFound: undefined, me: ME });
  assert.deepEqual(s, { known: true, other: false, ticketNo: "400001", name: "Me", department: { code: 98540 }, contactNo: "9434791234" });
});

test("for another person nothing is known until their ticket is verified, then everything is theirs and nothing is yours", () => {
  assert.deepEqual(whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: undefined, me: ME }), { known: false, other: true });
  const s = whoIsItAbout({ essPasswordType: false, essAffected: undefined, otherMode: true, otherFound: THEM, me: ME });
  assert.deepEqual(s, { known: true, other: true, ticketNo: "222222", name: "Them", department: { code: 12345 }, contactNo: "9434790000" });
  assert.ok(!JSON.stringify(s).includes("400001") && !JSON.stringify(s).includes("98540"), "no trace of the person raising it");
});

test("an ESS password reset is always about the colleague, whether or not the person raising it is an admin", () => {
  assert.equal(whoIsItAbout({ essPasswordType: true, essAffected: THEM, otherMode: false, otherFound: undefined, me: ME }).known, true);
  assert.deepEqual(whoIsItAbout({ essPasswordType: true, essAffected: undefined, otherMode: true, otherFound: THEM, me: ME }), { known: false, other: true }, "the colleague comes first, even when Another User is on");
});

test("the server finds the person the same way: the ESS colleague first, an admin's chosen user, else the signed-in person", () => {
  assert.deepEqual(pickSubjectRef({ role: "standard" }, { incidentType: "ESS Password", affectedTicketNo: "222222" }), { kind: "ticket", ticketNo: "222222" });
  assert.deepEqual(pickSubjectRef({ role: "admin" }, { incidentType: "ESS Password", affectedTicketNo: "222222", affectedUserId: "u1" }), { kind: "ticket", ticketNo: "222222" });
  assert.deepEqual(pickSubjectRef({ role: "admin" }, { incidentType: "Network", affectedUserId: "u1" }), { kind: "id", id: "u1" });
  assert.deepEqual(pickSubjectRef({ role: "sys_admin" }, { incidentType: "Network", affectedUserId: "u1" }), { kind: "id", id: "u1" });
});

test("only an admin can raise for another user; anybody else sending an id is treated as raising for themselves", () => {
  assert.deepEqual(pickSubjectRef({ role: "standard" }, { incidentType: "Network", affectedUserId: "u1" }), { kind: "self" });
  assert.deepEqual(pickSubjectRef({ role: "admin" }, { incidentType: "Network" }), { kind: "self" });
  assert.deepEqual(pickSubjectRef({ role: "standard" }, { incidentType: "ESS Password", affectedTicketNo: "12" }), { kind: "self" }, "a malformed ticket is not a colleague");
});
