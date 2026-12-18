// lib/vendor-wait.test.ts: I check that after the admin refers a job to the Network or Biometric team, the admin's form is off until the team writes (lib/vendor-wait.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waitingForVendor } from "./vendor-wait";
import { canUpdateIncident } from "./incident-access";
import { formDisabled, formHoldNote, viewerFlags } from "./incident-view-rules";
import type { IncidentDTO } from "./types";

const e = (action: string, authorRole: string | null = null, i = 0) => ({ id: String(i), timestamp: `2026-12-18T10:0${i}:00Z`, author: "x", authorRole, action, comment: "c", isEdited: false, incidentId: "I1" });
const inc = (trail: ReturnType<typeof e>[], status = "Processed"): IncidentDTO => ({
  id: "I1", shiftDate: "", jobTitle: "t", description: "d", priority: "High", status, reportedOn: "", assignedTeam: "C&IT", incidentTypeId: "1", requestorId: "2",
  incidentType: { id: "1", name: "NETWORK" }, requestor: { id: "2", role: "standard", name: "R", ticketNo: "111111" }, auditTrail: trail,
});
const referred = [e("Action Taken", "admin", 0), e("Referred to Vendor", "admin", 1)];

test("referred: the admin waits; no referral: no wait", () => {
  assert.equal(waitingForVendor(inc(referred)), true);
  assert.equal(waitingForVendor(inc([e("Action Taken", "admin", 0)])), false);
});

test("the team's comment or report opens it; the caller's or another admin's entry does not", () => {
  assert.equal(waitingForVendor(inc([...referred, e("Action Taken", "network_amc", 2)])), false);
  assert.equal(waitingForVendor(inc([...referred, e("Report: Solved", "biometric_amc", 2)])), false);
  assert.equal(waitingForVendor(inc([...referred, e("Action Taken", "standard", 2)])), true, "the caller wrote");
  assert.equal(waitingForVendor(inc([...referred, e("Action Taken", "admin", 2)])), true);
  assert.equal(waitingForVendor(inc([...referred, e("Action Taken", null, 2)])), true, "an entry with no known role is not the team");
});

test("a second referral waits again; a new round or an ended incident does not hold the admin", () => {
  assert.equal(waitingForVendor(inc([...referred, e("Action Taken", "network_amc", 2), e("Referred to Vendor", "admin", 3)])), true);
  assert.equal(waitingForVendor(inc([...referred, e("Re-open", "standard", 2)].map((x, i) => (i === 2 ? { ...x, action: "re_open" } : x)))), false);
  assert.equal(waitingForVendor(inc(referred, "Closed")), false);
  assert.equal(waitingForVendor(inc(referred, "Resolved")), false);
});

test("on the screen: the admin's form is off with the plain line; the team's own form and the caller are not held; the admin who is also the caller is held too (he referred it)", () => {
  const i = inc(referred);
  const admin = viewerFlags({ role: "admin", ticketNo: "999999" }, i);
  assert.equal(formDisabled(admin, i), true);
  assert.match(formHoldNote("admin", i, true) ?? "", /referred this to the team/);
  assert.equal(formDisabled(viewerFlags({ role: "sys_admin", ticketNo: "999998" }, i), i), true, "sup-admin too");
  assert.equal(formDisabled(viewerFlags({ role: "network_amc", ticketNo: "555555" }, i), i), false);
  assert.equal(formDisabled(viewerFlags({ role: "admin", ticketNo: "111111" }, i), i), true, "he raised it himself and then referred it: the team still has the job");
  const answered = inc([...referred, e("Action Taken", "network_amc", 2)]);
  assert.equal(formDisabled(viewerFlags({ role: "admin", ticketNo: "999999" }, answered), answered), false);
});

test("on the server: the admin's change is refused while the team has not written; the team may write", () => {
  const i = inc(referred);
  const refused = canUpdateIncident({ role: "admin", ticketNo: "999999" }, i, { comment: "hello" });
  assert.equal(refused.ok, false);
  assert.equal(canUpdateIncident({ role: "network_amc", ticketNo: "555555" }, i, { comment: "on my way" }).ok, true);
  const answered = inc([...referred, e("Action Taken", "network_amc", 2)]);
  assert.equal(canUpdateIncident({ role: "admin", ticketNo: "999999" }, answered, { comment: "thanks" }).ok, true);
});

test("the data load puts authorRole on the team's entries, only when the incident was referred", () => {
  const repo = readFileSync(new URL("./incident-repo-typeorm.ts", import.meta.url), "utf8");
  assert.match(repo, /stampVendorAuthors\(manager, entities, incident\)/);
  // the vendors are looked up in their own accounts table (display name), not in the staff table: the first version read the wrong table and the admin's form never opened
  assert.match(repo, /entities\.VendorAccount\)\.createQueryBuilder\("account"\)/);
  assert.match(repo, /if \(!trail\.some\(\(e\) => e\.action === AUDIT_ACTIONS\.REFERRED_TO_VENDOR\)\) return;/);
});

test("a report the team took back is no word from the team: the admin is held again", () => {
  assert.equal(waitingForVendor(inc([...referred, e("Report: Withdrawn", "network_amc", 2)])), true);
});
