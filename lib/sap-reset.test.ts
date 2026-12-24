// lib/sap-reset.test.ts: what an SAP reset records, for a single user and for a group (my rule, 2026-12-23).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SAP_AFTER_RESET_POINTS, SAP_DEFAULT_PASSWORD, askedGroupAction, groupResetComment, singleResetComment } from "./sap-reset";
import { commentLines } from "./pdf-comment";

test("the person is told, point by point, to sign in with the default password, change it at once, and not reuse the last 5", () => {
  assert.equal(SAP_AFTER_RESET_POINTS.length, 3);
  assert.match(SAP_AFTER_RESET_POINTS[0], /welcome123/);
  assert.match(SAP_AFTER_RESET_POINTS[1], /change the default password/);
  assert.match(SAP_AFTER_RESET_POINTS[2], /previous 5 passwords/);
});

test("a single user's reset keeps its line and gains the numbered points", () => {
  const c = singleResetComment({ name: "A B", sailPNo: "D001807" });
  assert.match(c, /^SAP Password for user A B \(D001807\) was reset\.\n\*\*ID : D001807 ;&nbsp;&nbsp;&nbsp;New Password : welcome123\*\*/);
  assert.match(c, /\*\*1\.\*\* Sign in to SAP/);
  assert.match(c, /\*\*3\.\*\* Choose a new password/);
});

test("a group reset names the ID in small letters, gives the default password and the points; an unlock only changes nothing", () => {
  const r = groupResetComment({ loginId: "CCMSI", action: "reset_and_unlock" });
  assert.match(r, /group SAP ID ccmsi was reset and the ID was unlocked/);
  assert.match(r, /New Password : welcome123/);
  assert.match(r, /\*\*2\.\*\* SAP will at once/);
  const u = groupResetComment({ loginId: "ccmsi", action: "unlock_only" });
  assert.match(u, /ccmsi was unlocked\. Its password was not changed/);
  assert.doesNotMatch(u, new RegExp(SAP_DEFAULT_PASSWORD));
  assert.doesNotMatch(u, /What to do next/);
});

test("the PDF reads the new comments line by line, the ID and password lines bold", () => {
  const lines = commentLines(groupResetComment({ loginId: "ccmsi", action: "reset_and_unlock" }));
  assert.ok(lines.some((l) => l.bold && l.text === "ID : ccmsi"));
  assert.ok(lines.some((l) => l.bold && l.text === "New Password : welcome123"));
});

test("what is done is what the person asked for when raising", () => {
  assert.equal(askedGroupAction({ action: "Just unlock the ID (user will use existing password)" }), "unlock_only");
  assert.equal(askedGroupAction({ action: "Reset password & unlock the ID (user unsure of current password)" }), "reset_and_unlock");
  assert.equal(askedGroupAction({ action: "" }), "reset_and_unlock");
});

test("the one Reset SAP Password button opens the group dialog for a group user, and the server decides the kind from the incident, not from the request", () => {
  const dialog = readFileSync(join(process.cwd(), "components", "incident", "dialogs", "ResetSapDialog.tsx"), "utf8");
  assert.match(dialog, /account\.mode === "group" \? <ResetGroupSapDialog/);
  const route = readFileSync(join(process.cwd(), "app", "api", "admin", "change-sap-password", "route.ts"), "utf8");
  assert.match(route, /parseSapAccount\(parseDescription\(incident\.description\)\.sapAccount\)/);
  assert.match(route, /askedGroupAction\(account\)/);
  assert.doesNotMatch(route, /groupAction/, "the request cannot change the person's choice");
  assert.ok(route.indexOf("await verifyAdminPassword") < route.indexOf("await createAuditLog"), "the admin's password is checked before anything is recorded");
});
