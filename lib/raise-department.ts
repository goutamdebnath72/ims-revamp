// lib/raise-department.ts
//
// THE DEPARTMENT BOX OF THE RAISE FORM FILLS ITSELF. Whoever the incident is about, their ticket number is known (your own, or the one typed for the affected person), and the employee table maps a ticket to a department. So nobody picks a department by hand any more:
//   - for yourself: your own department (from your sign-in);
//   - for another person (an admin's "Another User", or the affected colleague of an ESS password reset): the department of the person the ticket was verified to belong to, which appears as soon as the ticket is verified;
//   - when the table has no department code for that person (or the code is not in the list), the box falls back to the old choice list, so nobody is ever stuck.
// Pure, so tests can pin it. Location stays a free text box and is not touched here.
import type { DepartmentDTO } from "./types";

/** What the employee table says about a person's department: its CODE, and nothing else is used. */
export interface DepartmentRef {
  code?: number | string | null;
}

/** The person the incident is about, as far as the department box needs (lib/raise-subject.ts decides who that is): nobody yet, or somebody with whatever their record says about the department. */
export type RaisePerson = { known: false } | { known: true; department: DepartmentRef | null; /** a caller who is not a DSP employee (lib/outside-caller.ts): I have no department to ask */ caller?: boolean };

export type DepartmentPlan =
  | { kind: "known"; id: string; name: string } // fill it in and lock it
  | { kind: "waiting" } // the person is not known yet: empty and locked until they are
  | { kind: "loading" } // the list of departments has not arrived yet
  | { kind: "choose" } // the person is known but their department cannot be matched: choose by hand
  | { kind: "none" }; // a caller who is not a DSP employee: I ask no department (my rule, 2026-12-18); the name and organisation given say who they are instead

/** The department in the list that the person's department code points to. Only the code is used (the mapping of ticket number to department code in the employee table), never the name or the id, so a renamed department cannot break it. */
export function matchDepartment(list: readonly DepartmentDTO[], ref: DepartmentRef | null | undefined): DepartmentDTO | null {
  if (!ref || ref.code === null || ref.code === undefined || ref.code === "") return null;
  const code = Number(ref.code);
  return Number.isFinite(code) ? (list.find((d) => Number(d.code) === code) ?? null) : null;
}

/** What the department box should do. */
export function planDepartment(departments: readonly DepartmentDTO[] | undefined, person: RaisePerson): DepartmentPlan {
  if (!person.known) return { kind: "waiting" };
  if (person.caller) return { kind: "none" };
  if (!departments) return { kind: "loading" };
  const hit = matchDepartment(departments, person.department);
  return hit ? { kind: "known", id: hit.id, name: hit.name } : { kind: "choose" };
}
