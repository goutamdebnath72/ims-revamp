// lib/list-options.ts
//
// THE TWO LISTS EVERY IMS SCREEN CHOOSES FROM (the incident types and the departments), written once: where they are fetched from, and how a list becomes the {value, label} choices of a dropdown (my rule, 2026-12-23).
// The raise form, the search form, the admin's change-type list and the menu's "fetch ahead" all use these, so a type or a department is named and shown the same everywhere. The React side is hooks/useLists.ts. Pure: no screen, no database.
// (The lists themselves are kept in the database: the types in ims.incident_types, the departments in the intranet's table; the shared apps' own rules are in dsp-shared.)
import { citName } from "dsp-shared/citName";
import type { DepartmentDTO, IncidentTypeDTO } from "./types";

export const INCIDENT_TYPES_URL = "/api/incident-types";
export const DEPARTMENTS_URL = "/api/departments";

export interface ListChoice { value: string; label: string }

/** The incident types as dropdown choices: the name is both the value and the words. */
export function incidentTypeOptions(types: readonly IncidentTypeDTO[] | null | undefined): ListChoice[] {
  return (types ?? []).map((t) => ({ value: t.name, label: t.name }));
}

/** The departments as dropdown choices. The form keeps the department's id; the search form filters by its name (`by`). Names are shown the way C&IT is always written (dsp-shared/citName). */
export function departmentOptions(departments: readonly DepartmentDTO[] | null | undefined, by: "id" | "name" = "id"): ListChoice[] {
  return (departments ?? []).map((d) => ({ value: by === "id" ? d.id : d.name, label: citName(d.name) }));
}
