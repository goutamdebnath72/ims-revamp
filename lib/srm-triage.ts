// lib/srm-triage.ts
//
// THE LOGIC OF THE "SRM PORTAL" INCIDENT TYPE, pure (no screen, no database). The screen is components/raise/srm/SrmTroubleshooter.tsx.
// Why it exists (the owner, 2026-12-12): under this type MANY people only want the LOGIN PASSWORD of their SRM account changed. That is not an incident: the person logs in to SAP and sends a mail to one user ID from inside SAP (SAP's own mail), and the password is changed from there. So ONE question is asked first:
//   "password"  - the person wants the SRM login password changed  -> they are told what to do and may leave the form; nothing is raised, so the form is NOT ready (no Step 2);
//   "other"     - anything else is wrong with SRM Portal          -> the form is ready; the choice is written into the incident's description (like the other self-checks) and the person raises it as usual.
// THE MAIL ID is SRM_PASSWORD_MAIL_ID below. The owner is not sure it is the right one ("maybe incorrect, so later correction may be needed"): it is written ONCE, here, and every screen takes it from here. SAP user IDs are not case-sensitive, so the capital or small letters the person types do not matter.

/** The user ID the person sends the mail to, from inside SAP. Correct it here, and only here, if it is wrong. */
export const SRM_PASSWORD_MAIL_ID = "dsp_epimin";

export type SrmNeed = "" | "password" | "other";

export interface SrmTriage {
  /** Step 2 may open: the person said it is something other than a password change. */
  ready: boolean;
  /** The person only needs the password changed: the advice is shown and no incident is needed. */
  advice: boolean;
  summaryLines: string[];
}

/** The SRM Portal type: any type whose name has "srm portal" in it ("SAP FUNCTIONAL - MM/SRM" is another type and is not meant). */
export function isSrmIncidentType(typeName?: string | null): boolean {
  return String(typeName ?? "").toLowerCase().includes("srm portal");
}

/** What the person is told to do, in short and simple English (the mail id is written the same way everywhere). */
export const SRM_ADVICE_TITLE = "You do not need to raise an incident";
export const SRM_ADVICE_STEPS: readonly string[] = [
  "Log in to SAP.",
  `After you log in, send a mail to the ID ${SRM_PASSWORD_MAIL_ID.toUpperCase()}. Send it from inside your own SAP account.`,
  "Capital or small letters do not matter in this ID.",
];
export const SRM_ADVICE_TEXT = SRM_ADVICE_STEPS.join(" ");

const HEAD = "=== SRM Portal Check (Sequential Log) ===";

export function srmTriage(need: SrmNeed): SrmTriage {
  if (need === "other") {
    return {
      ready: true,
      advice: false,
      summaryLines: [
        HEAD,
        "1. Reason: The person does NOT want the SRM login password changed; something else is wrong with SRM Portal.",
        "RESULT: Not a password change request. The person raised the incident for the other problem written above.",
      ],
    };
  }
  return { ready: false, advice: need === "password", summaryLines: [] };
}
