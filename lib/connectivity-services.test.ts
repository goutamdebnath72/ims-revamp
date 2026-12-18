import test from "node:test";
import assert from "node:assert/strict";
import { notApplicableParts } from "./connectivity-services";

// My rule, 2026-12-18: SAP and iLink need no proxy, so for them "not applicable" means only "Not Installed"; Internet (Google) needs the Windows proxy, so for it it means "Proxy Not Set".
test("not applicable answers keep their own reason", () => {
  assert.deepEqual(notApplicableParts(["sap", "ilink"]), ["Not Installed: SAP, iLink"]);
  assert.deepEqual(notApplicableParts(["internet"]), ["Proxy Not Set: Internet (Google / sail.in)"]);
  assert.deepEqual(notApplicableParts(["sap", "internet"]), ["Not Installed: SAP", "Proxy Not Set: Internet (Google / sail.in)"]);
  assert.deepEqual(notApplicableParts([]), []);
});
