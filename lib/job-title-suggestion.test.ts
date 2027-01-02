// lib/job-title-suggestion.test.ts
// The Job Title the Raise page starts with (lib/job-title-suggestion.ts): short, one for each real type, and the person's own words are never replaced.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JOB_TITLE_MAX } from "./raise-rules";
import { SUGGESTED_TITLES, suggestJobTitle } from "./job-title-suggestion";

// the types of the live list on 2026-12-24 (ims.incident_types); OTHERS is left out on purpose: nobody can guess its job
const TYPES = ["EPMS PASSWORD", "BAMS", "CCTV", "DSP.COM APPLICATIONS", "ESS PASSWORD", "ILINK INSTALLATION", "INFRASTRUCTURE", "INTERNET", "JAGRITI", "NETWORK", "NEW DESKTOP", "PAYROLL", "PC & PERIPHERALS", "POWER", "PRINTERS", "PROCESS CONTROL", "SAIL.IN", "SAP CONNECTIVITY", "SAP FUNCTIONAL", "SAP FUNCTIONAL - BI", "SAP FUNCTIONAL - CO", "SAP FUNCTIONAL - FI", "SAP FUNCTIONAL - MM/SRM", "SAP FUNCTIONAL - PM", "SAP FUNCTIONAL - PP", "SAP FUNCTIONAL - QM", "SAP FUNCTIONAL - RE", "SAP FUNCTIONAL - SD", "SAP GUI INSTALLATION", "SAP PASSWORD/AUTHENTICATION", "SAP PORTAL", "SAP-CHANGE MGMT(TR)", "SAP-ROLE MGMT", "SAP-USER ACCESS MGMT", "SBI PAYMENT GATEWAY", "SECURITY", "SRM PORTAL", "VC SUPPORT", "VPN", "WEB APPLICATION DEVELOPMENT", "WEBMAIL", "WINDOWS ACTIVATION", "WINDOWS MAIL"];

test("every type has a title, and every title fits the Job Title box", () => {
  for (const t of TYPES) assert.ok(suggestJobTitle(t), t);
  for (const s of SUGGESTED_TITLES) assert.ok(s.length > 0 && s.length <= JOB_TITLE_MAX, `${s} (${s.length})`);
  assert.equal(suggestJobTitle("OTHERS"), "");
  assert.equal(suggestJobTitle(""), "");
  assert.equal(suggestJobTitle("A NEW TYPE"), "");
});

test("the type name is matched as the list writes it, in any capitals and spacing", () => {
  assert.equal(suggestJobTitle("network"), "No network on PC");
  assert.equal(suggestJobTitle("  Pc  &  Peripherals "), "PC or peripheral not working");
  assert.equal(suggestJobTitle("BIOMETRIC"), suggestJobTitle("BAMS"));
});

test("the form keeps the box with the one fill-in helper: it follows the type until the person writes, edits or clears it", () => {
  const form = readFileSync(new URL("../components/raise/RaiseIncidentForm.tsx", import.meta.url), "utf8");
  assert.match(form, /useAutoFill\(suggestJobTitle\(formData\.incidentType, \{ mode: sapUserMode, action: sapMultiAction \}\), formData\.jobTitle, titleTouchedRef,/);
  assert.match(form, /if \(name === "jobTitle"\) titleTouchedRef\.current = true;/);
  assert.match(form, /titleTouchedRef\.current = false;\s*setFormData\(initialFormState\)/); // started over: the type fills it again
});

test("SAP PASSWORD: an ID that is a SAIL P/No can only be reset; another ID is unlocked or reset and unlocked as chosen; until chosen both are named", () => {
  const t = "SAP PASSWORD/AUTHENTICATION";
  assert.equal(suggestJobTitle(t), "SAP password reset or unlock");
  assert.equal(suggestJobTitle(t, { mode: "", action: "" }), "SAP password reset or unlock");
  assert.equal(suggestJobTitle(t, { mode: "single", action: "" }), "SAP password reset needed");
  assert.equal(suggestJobTitle(t, { mode: "single", action: "unlock_only" }), "SAP password reset needed"); // a leftover choice of the other kind never makes a P/No ID "unlock"
  assert.equal(suggestJobTitle(t, { mode: "multi", action: "" }), "SAP password reset or unlock");
  assert.equal(suggestJobTitle(t, { mode: "multi", action: "unlock_only" }), "SAP ID unlock needed");
  assert.equal(suggestJobTitle(t, { mode: "multi", action: "reset_and_unlock" }), "SAP password reset and ID unlock");
  assert.equal(suggestJobTitle("network", { mode: "single" }), "No network on PC"); // other types ignore it
});
