// lib/follow-up-note.ts
//
// THE REMINDER A PERSON GETS AFTER RAISING AN INCIDENT. The habit it answers: people raise an incident, forget it, assume C&IT will simply hand them a working PC, and never close the incident themselves, so an admin has to close it with remarks of the admin's own.
// So the success screen carries a thin, long box with two messages (check the progress now and then; when it is resolved, close it yourself with a comment). It never goes away by itself; only the person can close it, with the cross at its top right.
// It is for the people who raise incidents for themselves: not for the admins, who are the ones who close them.
export const FOLLOW_UP_MESSAGES = [
  { title: "Check on it now and then", text: "Open your incident from time to time: the admin or the vendor may have written a comment or asked you something." },
  { title: "Close it when it is resolved", text: "When it is marked resolved, please close it yourself with a short comment. Until you do, it stays open." },
] as const;

export function needsFollowUpNote(role: string | null | undefined): boolean {
  return role !== "admin" && role !== "sys_admin";
}
