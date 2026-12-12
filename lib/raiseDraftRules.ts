// lib/raiseDraftRules.ts
//
// When is a saved /raise draft worth sending the person back to? Pure, shared by sign-in (/login, /enter) and the draft API.
// A draft with only a stray letter typed in (no incident type chosen) is kept, and /raise still restores it when opened, but it must not hijack every sign-in for the next 4 hours.
// Choosing an incident type is the point where troubleshooting (and "Prepare for PC restart") begins.

/** The priority the form opens with (components/raise/constants.ts initialFormState): choosing it again is not a choice. */
export const DEFAULT_PRIORITY = "Medium";

/** The boxes of the /raise form as far as "did the person do anything?" needs them. */
export interface OwnWorkInput {
  formData?: {
    incidentType?: string;
    jobTitle?: string;
    description?: string;
    areaPax?: string;
    affectedTicketNo?: string;
    priority?: string;
  } | null;
  affectedTicketNoInput?: string;
}

/**
 * Has the person themselves chosen or typed anything on /raise? This decides when the page starts to keep a draft (and when a kept draft is worth bringing back).
 * Department, Location and Contact Number are NOT counted: the page fills them by itself (employee directory, remembered place, own CUG), so a person who only opened the page, or only looked at it and went elsewhere, has made no work to keep.
 * Without this, every visit saved a draft, and coming back showed "Resumed from Your Exact Last Step" over an empty form.
 */
export function hasOwnWork(input: OwnWorkInput | null | undefined): boolean {
  const f = input?.formData;
  if (!f) return false;
  const filled = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  return (
    filled(f.incidentType) ||
    filled(f.jobTitle) ||
    filled(f.description) ||
    filled(f.areaPax) ||
    filled(f.affectedTicketNo) ||
    filled(input?.affectedTicketNoInput) ||
    (filled(f.priority) && f.priority !== DEFAULT_PRIORITY)
  );
}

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
