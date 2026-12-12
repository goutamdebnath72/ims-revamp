// lib/follow-up-note.ts
//
// THE REMINDER A PERSON GETS AFTER RAISING AN INCIDENT. The habit it answers: people raise an incident, forget it, assume C&IT will simply hand them a working PC, and never close the incident themselves, so an admin has to close it with remarks of the admin's own.
// So the same box with two messages is shown twice: on the form, right above the Submit button (before the incident is raised), and on the success screen (where it stays until the person closes it with the cross at its top right).
// THE WORDS NEVER NAME A NUMBER OF DAYS and never say that an admin will close it in the end: the owner's rule (2026-12-11), because such a hint would tell people they need not close it themselves. Some incidents really do take a month, so "keep following it" is said without a time.
// It is for the people who raise incidents for themselves: not for the admins, who are the ones who close them.
export const FOLLOW_UP_HEADING = "Your part does not end at Submit";
export const FOLLOW_UP_MESSAGES = [
  { title: "Follow it up", text: "Open this incident again and again, however long it takes, and read who has written what. The admin, the vendor or Telecom may have asked you something, and it cannot move forward without your reply." },
  { title: "Close it yourself after the resolution", text: "As the person who raised it, you must close it with a short comment once it is resolved. If you are not satisfied, re-open it instead. Do not leave it open and forget it." },
] as const;

export function needsFollowUpNote(role: string | null | undefined): boolean {
  return role !== "admin" && role !== "sys_admin";
}
