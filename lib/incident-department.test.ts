// lib/incident-department.test.ts — which department the results table shows.
import test from "node:test";
import assert from "node:assert/strict";
import { incidentDepartment } from "./incident-department";

const raiser = { ticketNo: "100001", department: { name: "C & IT" } };
const colleague = { ticketNo: "200002", department: { name: "SMS-CCP (OPRN)" } };

test("raised for yourself: your own department", () => {
  assert.equal(incidentDepartment({ requestor: colleague }), "SMS-CCP (OPRN)");
});

test("raised on behalf: the affected person's department, not the raiser's", () => {
  assert.equal(incidentDepartment({ requestor: raiser, affectedUser: colleague, affectedTicketNo: "200002" }), "SMS-CCP (OPRN)");
});

test("about a colleague with no IMS record: nothing, never the raiser's department", () => {
  assert.equal(incidentDepartment({ requestor: raiser, affectedUser: null, affectedTicketNo: "200002" }), "");
});

test("the affected ticket is the raiser's own ticket: the raiser's department", () => {
  assert.equal(incidentDepartment({ requestor: raiser, affectedTicketNo: "100001" }), "C&IT");
});

test("C & IT is written C&IT", () => {
  assert.equal(incidentDepartment({ requestor: { department: { name: "C & IT (TECH)" } } }), "C&IT (TECH)");
});

test("no department on the record: empty", () => {
  assert.equal(incidentDepartment({ requestor: { ticketNo: "1", department: null } }), "");
  assert.equal(incidentDepartment({}), "");
});
