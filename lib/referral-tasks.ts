// lib/referral-tasks.ts
//
// THE TEAMS AN ADMIN CAN REFER AN INCIDENT TO, and the tasks each team can be asked for. One list for the one referral dialog (before, two dialog files each held their own copy of the same code with a different list). The team names are the ones the server stores (lib/constants TEAMS).
import { TEAMS } from "@/lib/constants";

export interface ReferralTeam {
  /** The team's name as stored on the incident. */
  team: string;
  title: string;
  intro: string;
  tasks: readonly string[];
}

export interface ReferralSubmitPayload { tasks: string[]; comment: string; assignedTeam: string }

export const TELECOM_REFERRAL: ReferralTeam = {
  team: TEAMS.TELECOM,
  title: "Refer incident to Telecom",
  intro: "Choose the tasks needed from the Telecom department and add any instructions.",
  tasks: ["OFC (Optical Fiber Cable) issue", "Media Converter (MC) issue", "UTP Cable replacement", "RJ-45 Connector replacement", "Modem issue", "I/O Box issue", "Camera issue"],
};

export const ETL_REFERRAL: ReferralTeam = {
  team: TEAMS.ETL,
  title: "Refer incident to ETL",
  intro: "Choose the tasks needed from the ETL team and add any instructions.",
  tasks: ["Hardware Issue", "OS Related Issue"],
};

/** A referral can be sent with at least one task and a comment. */
export const referralReady = (tasks: readonly string[], comment: string): boolean => tasks.length > 0 && comment.trim() !== "";
