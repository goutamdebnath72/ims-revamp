// lib/raiseDraftRules.ts
//
// When is a saved /raise draft worth sending the person back to? Pure, shared by sign-in (/login, /enter) and the draft API.
// A draft with only a stray letter typed in (no incident type chosen) is kept, and /raise still restores it when opened, but it must not hijack every sign-in for the next 4 hours.
// Choosing an incident type is the point where troubleshooting (and "Prepare for PC restart") begins.

/** How long a saved draft is kept, in hours. The server deletes it after this; the "your work is saved" notice tells the person the same number. */
export const DRAFT_TTL_HOURS = 4;

/** How long a "skip sign-in" restart pass lasts, in minutes (lib/restartPass.ts uses the same number). */
export const RESTART_PASS_MINUTES = 20;

export function isResumableDraft(snapshot: unknown): boolean {
  if (!snapshot || typeof snapshot !== "object") return false;
  const formData = (snapshot as { formData?: unknown }).formData;
  if (!formData || typeof formData !== "object") return false;
  const type = (formData as { incidentType?: unknown }).incidentType;
  return typeof type === "string" && type.trim().length > 0;
}

/** The same rule for the JSON text kept in the database; unreadable text is not resumable. */
export function isResumableDraftJson(payloadJson: string): boolean {
  try {
    return isResumableDraft(JSON.parse(payloadJson));
  } catch {
    return false;
  }
}
