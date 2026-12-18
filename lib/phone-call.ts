// lib/phone-call.ts
//
// ADMINS HAVE NO WAY OUT OF THE CHECK; STANDARD USERS KEEP IT (my rule, 2026-12-18). The bypass ("Request Visit Directly", "Skip & Raise Directly") is a privilege of the standard user, who may raise from another PC, or an executive of the department may raise for them. It is strictly NOT available to an admin or a sup-admin, whoever they raise for: they are bound to do the prepared check, over the phone, with the help of the affected person or the one who raised the incident.
// When somebody rings the C&IT help desk with a confusing complaint ("no Internet", "no network", "dsp.com does not open") the admin on duty raises the incident for the caller, employee or not (lib/outside-caller.ts), and does the prepared self-check of the incident type WITH the caller on the line: the caller does each step on the PC, and the admin answers for them.
// That is how I find the right type of incident, and it makes the self-check part of the incident, which is also what lets the admin refer it later (lib/troubleshooting.ts: a finished self-check is enough, so no second phone record is needed).
// So for an admin or sup-admin I do not offer the checks' way out, and a draft saved on one of them goes back to the check (`noWayOut`). For everybody else nothing changes. Separately, my form tells each check who it is raising for with the `onBehalfOf` prop (the caller's name, "" while not known yet, `undefined` when raising for oneself): that only words the questions for the admin ("Ask the caller...").
// Pure. I guard it with lib/phone-call.test.ts.

/** The value of the `onBehalfOf` prop my raise form gives a check. */
export type OnBehalfOf = string | undefined;

/** The person raising is an admin or sup-admin: I do not offer the way out of the check. */
export const noWayOut = (isAdmin: boolean): boolean => isAdmin;

/** The admin is raising over the phone for another person: I word the questions for the admin to ask. */
export const isPhoneCall = (onBehalfOf: OnBehalfOf): boolean => onBehalfOf !== undefined;

/** What my form passes: the caller's name when an admin raises for another person, else nothing. */
export function onBehalfOfFor(adminRaisingForOther: boolean, callerName: string | null | undefined): OnBehalfOf {
  return adminRaisingForOther ? (callerName ?? "") : undefined;
}
