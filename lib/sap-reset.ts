// lib/sap-reset.ts
//
// THE RULES OF AN ADMIN'S SAP PASSWORD RESET, once, for the dialog (what is offered) and the server (what is recorded) (my rule, 2026-12-23).
// SAP is not connected to IMS: the admin does the work in SAP and IMS records it in the incident, for the person to read. Two kinds of account:
//   - a single user (the person's own SAIL P/No): reset to the default password;
//   - a group user (one shared SAP ID that the person typed when raising): either ONLY UNLOCK the ID (the group keeps its password), or RESET the password to the default and then UNLOCK the ID.
// The ID of a group is always written in small letters.
import type { SapAccount } from "./raise-journey";

/** The password the admin sets in SAP; SAP asks for a new one at the first sign-in. */
export const SAP_DEFAULT_PASSWORD = "welcome123";

/** How many earlier passwords SAP remembers: a new password may not match any of them. */
export const SAP_PASSWORDS_REMEMBERED = 5;

export const SAP_GROUP_ACTIONS = { UNLOCK_ONLY: "unlock_only", RESET_AND_UNLOCK: "reset_and_unlock" } as const;
export type SapGroupAction = (typeof SAP_GROUP_ACTIONS)[keyof typeof SAP_GROUP_ACTIONS];

export const SAP_GROUP_ACTION_LABELS: Record<SapGroupAction, { choice: string; detail: string }> = {
  unlock_only: { choice: "Only unlock the ID", detail: "The group keeps the password it already has and can sign in with it as soon as the ID is unlocked." },
  reset_and_unlock: { choice: `Reset the password to ${SAP_DEFAULT_PASSWORD}, then unlock`, detail: `First the password of the group ID is reset to ${SAP_DEFAULT_PASSWORD}, then the ID is unlocked. The group must choose a new password at the first sign-in.` },
};

/** What the person asked for when raising ("Just unlock the ID ..." or "Reset password & unlock the ID ..."). This is final: the admin and the sup-admin do not change it; a changed mind is a fresh incident (my rule, 2026-12-23). */
export function askedGroupAction(account: Pick<SapAccount, "action">): SapGroupAction {
  return /^just unlock/i.test(account.action.trim()) ? SAP_GROUP_ACTIONS.UNLOCK_ONLY : SAP_GROUP_ACTIONS.RESET_AND_UNLOCK;
}

/** What the person does after a reset, point by point: the same for a single user and for a group. */
export const SAP_AFTER_RESET_POINTS: readonly string[] = [
  `Sign in to SAP with the ID and the default password ${SAP_DEFAULT_PASSWORD} given above.`,
  "SAP will at once show the screen to change the default password.",
  `Choose a new password. It must not match any of your previous ${SAP_PASSWORDS_REMEMBERED} passwords.`,
];

const SPACING = "&nbsp;&nbsp;&nbsp;";

/** The numbered points as lines of an audit comment (each line stands alone: the comments are drawn one line at a time). */
function pointLines(): string {
  return ["**What to do next:**", ...SAP_AFTER_RESET_POINTS.map((p, i) => `**${i + 1}.** ${p}`)].join("\n");
}

/** The audit comment of a single user's reset. */
export function singleResetComment(p: { name: string; sailPNo: string }): string {
  return `SAP Password for user ${p.name} (${p.sailPNo}) was reset.\n**ID : ${p.sailPNo} ;${SPACING}New Password : ${SAP_DEFAULT_PASSWORD}**\n\n${pointLines()}`;
}

/** The audit comment of a group user's unlock, or reset and unlock. */
export function groupResetComment(p: { loginId: string; action: SapGroupAction }): string {
  const id = p.loginId.trim().toLowerCase();
  if (p.action === SAP_GROUP_ACTIONS.UNLOCK_ONLY) {
    return `The group SAP ID ${id} was unlocked. Its password was not changed: the group logs in with the password it already has.\n**ID : ${id} ;${SPACING}Password : not changed**`;
  }
  return `The password of the group SAP ID ${id} was reset and the ID was unlocked.\n**ID : ${id} ;${SPACING}New Password : ${SAP_DEFAULT_PASSWORD}**\n\n${pointLines()}`;
}
