// lib/contact-notice.test.ts : what the admin, sup-admin and the referred vendor/department are told about reaching the person.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contactNotice } from "./contact-notice";

test("active and available: the person can be called on the PAX", () => {
  const n = contactNotice({ active: "Yes", available: "Yes" }, "42099");
  assert.equal(n?.title, "You can call the person on this PAX");
  assert.match(n!.text, /PAX 42099 is active and they will be available/);
});

test("a CUG number given by a person who is not an executive is called a CUG number, with no 'active' answer", () => {
  const n = contactNotice({ active: "", available: "Yes" }, "9434791234");
  assert.equal(n?.title, "You can call the person on this CUG number");
  assert.match(n!.text, /they will be available at CUG number 9434791234/);
});

test("raised for somebody else the raiser's confirmation is said as such; no answers, or a No, give no notice", () => {
  const n = contactNotice({ active: "Yes", available: "Yes" }, "42099", true);
  assert.match(n!.text, /The person who raised it confirms that PAX 42099 is active and that the person this incident is about will be available/);
  assert.match(contactNotice({ active: "", available: "Yes" }, "9434791234", true)!.text, /will be available at CUG number 9434791234/);
  assert.equal(contactNotice({ active: "", available: "" }, "42099"), null);
  assert.equal(contactNotice({ active: "No", available: "" }, "42099"), null);
});

test("the incident page shows it to the admin and to a vendor / Telecom / ETL, never to the person himself", () => {
  const page = readFileSync(join(process.cwd(), "app", "(main)", "incidents", "[id]", "page.tsx"), "utf8");
  assert.match(page, /!flags\.isRequestor && \(flags\.isAdmin \|\| flags\.isAssignedAMC \|\| flags\.isTelecomUser \|\| flags\.isEtlUser\) && <ContactNotice/);
});
