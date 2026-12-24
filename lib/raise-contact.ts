// lib/raise-contact.ts
//
// THE CONTACT NUMBER BOX OF THE RAISE FORM, FILLED FOR EXECUTIVES. An executive (ticket number starting with 4) must give a CUG mobile number, and the employee table already holds it, so the box opens with their own.
// Everybody else gets an empty box on purpose: they give a 5-digit department PAX starting with 4, or the CUG of an executive of their department (the rule in lib/raise-rules.ts, unchanged). The number is only filled when it passes that same rule, so a stray value in the table never reaches the box.
// Pure, so tests can pin it.
import { DEPT_PAX_REGEX, isValidContactNumber } from "./raise-rules";

/** The number to put in the box when the form opens (or is cleared), or "" when the box should stay empty. `contactNo` is the signed-in person's own record. */
export function ownContactFor(isExecutive: boolean, contactNo: string | null | undefined): string {
  if (!isExecutive) return "";
  const digits = String(contactNo ?? "").trim();
  return isValidContactNumber(digits, true) ? digits : "";
}

/** When the incident is raised for somebody ELSE (an administrator or an executive on their behalf), the number must be that person's own: an executive's CUG (the box opens with it, filled by the app, and the existing rule asks for a CUG), a person who is not an executive has no CUG, so the raiser gives the 5-digit PAX of that person (owner, 2026-12-23: zero compromise). "" when the number is acceptable. */
export const OTHER_NEEDS_PAX = "Enter the 5-digit PAX (starting with 4) of the person this incident is about. A person who is not an executive has no CUG number of their own.";
export function otherPersonNumberProblem(isExecutive: boolean, forOther: boolean, contactNumber: unknown): string {
  if (!forOther || isExecutive) return "";
  return DEPT_PAX_REGEX.test(String(contactNumber ?? "").trim()) ? "" : OTHER_NEEDS_PAX;
}
