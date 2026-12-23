// lib/list-options.test.ts : the incident-type and department lists are fetched and turned into dropdown choices in one place (lib/list-options.ts, hooks/useLists.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { DEPARTMENTS_URL, INCIDENT_TYPES_URL, departmentOptions, incidentTypeOptions } from "./list-options";

test("incident types become choices whose value and words are the name", () => {
  assert.deepEqual(incidentTypeOptions([{ id: "1", name: "BAMS" }, { id: "2", name: "NETWORK" }]), [{ value: "BAMS", label: "BAMS" }, { value: "NETWORK", label: "NETWORK" }]);
  assert.deepEqual(incidentTypeOptions(undefined), []);
});

test("departments become choices by id (the forms) or by name (the search filter), C&IT written the usual way", () => {
  const d = [{ id: "d1", code: 1, name: "C&IT" }, { id: "d2", code: 2, name: "Blast Furnace" }] as never;
  assert.deepEqual(departmentOptions(d).map((c) => c.value), ["d1", "d2"]);
  assert.deepEqual(departmentOptions(d, "name").map((c) => c.value), ["C&IT", "Blast Furnace"]);
  assert.deepEqual(departmentOptions(null), []);
});

function sources(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(f) && !/\.test\./.test(f)) out.push(p);
  }
  return out;
}

test("no screen asks for the two lists by hand: they use hooks/useLists.ts", () => {
  assert.equal(INCIDENT_TYPES_URL, "/api/incident-types");
  assert.equal(DEPARTMENTS_URL, "/api/departments");
  const root = process.cwd();
  for (const dir of ["components", "app", "hooks"]) {
    for (const file of sources(join(root, dir))) {
      if (/hooks\/useLists\.ts$|app\/api\//.test(file)) continue;
      assert.doesNotMatch(readFileSync(file, "utf8"), /["']\/api\/(incident-types|departments)["']/, `${file} asks for a list by hand`);
    }
  }
});
