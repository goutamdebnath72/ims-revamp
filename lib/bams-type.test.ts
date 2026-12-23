// lib/bams-type.test.ts : the BAMS incident type is named once (lib/bams-type.ts) and every place that has to know it asks there.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { BAMS_SELF_CHECK_LABEL, BAMS_TYPE_NAME, BAMS_TYPE_NAMES_LOWER, isBamsTypeName } from "./bams-type";
import { isBiometricIncidentType } from "../components/raise/constants";
import { referralsOf, requiresTroubleshooting } from "./troubleshooting";
import { canFileReport } from "./field-report";
import { lockedTypeFor } from "./search-rules";
import { incidentsFor, ROLE_DASHBOARDS } from "./role-dashboards";

test("BAMS is the type name; the old name BIOMETRIC is still understood until the rename has run", () => {
  assert.equal(BAMS_TYPE_NAME, "BAMS");
  assert.deepEqual([...BAMS_TYPE_NAMES_LOWER], ["bams", "biometric"]);
  for (const n of ["BAMS", "bams", " Bams ", "BIOMETRIC", "Biometric"]) assert.equal(isBamsTypeName(n), true, n);
  for (const n of ["NETWORK", "CCTV", "BAMSX", "", null, undefined]) assert.equal(isBamsTypeName(n), false, String(n));
  assert.equal(BAMS_SELF_CHECK_LABEL, "BAMS Self-Check");
});

test("every rule that treated Biometric as a type now treats BAMS the same way", () => {
  assert.equal(isBiometricIncidentType("BAMS"), true);
  assert.deepEqual(referralsOf("BAMS"), ["biometric_vendor"]);
  assert.equal(requiresTroubleshooting("BAMS"), true);
  assert.equal(canFileReport("biometric_amc", { status: "Processed", incidentType: { name: "BAMS" } } as never), true);
  assert.equal(canFileReport("network_amc", { status: "Processed", incidentType: { name: "BAMS" } } as never), false);
  assert.equal(lockedTypeFor("biometric_amc"), "BAMS");
  const list = [{ status: "Processed", priority: "High", incidentType: { name: "BAMS" } }, { status: "Processed", priority: "High", incidentType: { name: "NETWORK" } }];
  assert.equal(incidentsFor(ROLE_DASHBOARDS.biometric, list).length, 1);
});

/** every file under the folders, with the sources only (no tests) */
function sources(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(f) && !/\.test\./.test(f)) out.push(p);
  }
  return out;
}

test("nobody writes the type's name by hand: only lib/bams-type.ts and lib/constants.ts do", () => {
  const root = process.cwd();
  for (const dir of ["lib", "components", "app"]) {
    for (const file of sources(join(root, dir))) {
      if (/lib\/bams-type\.ts$|lib\/constants\.ts$/.test(file)) continue;
      const text = readFileSync(file, "utf8");
      assert.doesNotMatch(text, /=== "biometric"|\.includes\("biometric"\)|"BIOMETRIC"|typeIs\([a-z]+, "Biometric"\)|roleTypeName: "Biometric"/, `${file} names the BAMS type by hand`);
    }
  }
});
