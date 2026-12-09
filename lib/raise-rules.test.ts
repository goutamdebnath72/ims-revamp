import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidContactNumber,
  validateRaiseSubmission,
  type RaiseSubmission,
} from "./raise-rules";

const staff = { ticketNo: "312345" };
const executive = { ticketNo: "412345" };

const valid = (over: RaiseSubmission = {}): RaiseSubmission => ({
  incidentType: "NETWORK",
  priority: "Medium",
  jobTitle: "Network down",
  description: "Cannot open any site.",
  location: "SMS-II",
  contactNumber: "42046",
  ...over,
});

test("a complete submission is accepted", () => {
  assert.equal(validateRaiseSubmission(valid(), staff), null);
});

test("contact number: staff give a 5-digit PAX or an executive CUG, executives only a CUG", () => {
  assert.equal(isValidContactNumber("42046", false), true);
  assert.equal(isValidContactNumber("9434791234", false), true);
  assert.equal(isValidContactNumber("9434778966", false), true);
  assert.equal(isValidContactNumber("9434776105", true), true);
  assert.equal(isValidContactNumber("42046", true), false);
  assert.equal(isValidContactNumber("40000", false), true, "starts with 4");
  for (const bad of ["12345", "32046", "52046", "4204", "420466", "4204a", "04204"]) assert.equal(isValidContactNumber(bad, false), false, `${bad}: a PAX is five digits and starts with 4`);
  assert.equal(isValidContactNumber("9876543210", false), false);
  assert.equal(isValidContactNumber("", false), false);

  assert.match(validateRaiseSubmission(valid({ contactNumber: "123" }), staff) ?? "", /Contact|PAX/i);
  assert.equal(validateRaiseSubmission(valid({ contactNumber: "9434791234" }), executive), null);
  assert.match(validateRaiseSubmission(valid({ contactNumber: "42046" }), executive) ?? "", /CUG/);
});

test("job title: required, at most 25 characters (counted after trimming)", () => {
  assert.match(validateRaiseSubmission(valid({ jobTitle: "   " }), staff) ?? "", /Job Title is required/);
  assert.equal(validateRaiseSubmission(valid({ jobTitle: "x".repeat(25) }), staff), null);
  assert.equal(validateRaiseSubmission(valid({ jobTitle: `  ${"x".repeat(25)}  ` }), staff), null);
  assert.match(validateRaiseSubmission(valid({ jobTitle: "x".repeat(26) }), staff) ?? "", /25 characters/);
});

test("priority must be one of the three known values", () => {
  for (const p of ["Low", "Medium", "High"]) assert.equal(validateRaiseSubmission(valid({ priority: p }), staff), null);
  assert.match(validateRaiseSubmission(valid({ priority: "Urgent" }), staff) ?? "", /Priority/);
  assert.match(validateRaiseSubmission(valid({ priority: undefined }), staff) ?? "", /Priority/);
  assert.match(validateRaiseSubmission(valid({ priority: 3 }), staff) ?? "", /Priority/);
});

test("type, description and location are required; the description has a ceiling", () => {
  assert.match(validateRaiseSubmission(valid({ incidentType: "" }), staff) ?? "", /Incident Type/);
  assert.match(validateRaiseSubmission(valid({ description: "  " }), staff) ?? "", /Description is required/);
  assert.match(validateRaiseSubmission(valid({ description: "d".repeat(20_001) }), staff) ?? "", /too long/);
  assert.match(validateRaiseSubmission(valid({ location: "" }), staff) ?? "", /Location is required/);
});

test("an ESS password incident needs a 6-digit ticket that is not the requester's own", () => {
  const ess = { incidentType: "ESS PASSWORD" };
  assert.match(validateRaiseSubmission(valid({ ...ess }), staff) ?? "", /6-digit/);
  assert.match(validateRaiseSubmission(valid({ ...ess, affectedTicketNo: "12" }), staff) ?? "", /6-digit/);
  assert.match(validateRaiseSubmission(valid({ ...ess, affectedTicketNo: "312345" }), staff) ?? "", /yourself/);
  assert.equal(validateRaiseSubmission(valid({ ...ess, affectedTicketNo: "300001" }), staff), null);
});

test("a body that is not an object is refused", () => {
  assert.notEqual(validateRaiseSubmission(null, staff), null);
  assert.notEqual(validateRaiseSubmission(undefined, staff), null);
});

test("the contact-number rule is that of the person the incident is about, not of the person raising it", () => {
  const body = { incidentType: "Network", priority: "Low", jobTitle: "x", description: "x", location: "x", contactNumber: "42046" };
  assert.equal(validateRaiseSubmission(body, { ticketNo: "400001" }), "Validation failed: Enter a valid 10-digit executive CUG mobile number.", "raising for yourself as an executive: a PAX is not enough");
  assert.equal(validateRaiseSubmission(body, { ticketNo: "400001" }, "222222"), null, "on behalf of a non-executive: a PAX is fine");
  assert.match(String(validateRaiseSubmission(body, { ticketNo: "111111" }, "400002")), /10-digit executive CUG/, "on behalf of an executive: a CUG is needed");
});
