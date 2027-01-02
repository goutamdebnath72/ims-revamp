// lib/job-title-suggestion.ts
//
// THE JOB TITLE THE RAISE PAGE FILLS IN BY ITSELF, from the incident type (my request, 2026-12-24). Choosing a type puts a short, plain title in the Job Title box (at most JOB_TITLE_MAX = 35 letters), e.g. NETWORK -> "No network on PC". It is only a start: the person edits it, adds the place or the detail,
// or replaces it. The words for each type are chosen here, once; a type that is not listed (a new one, or OTHERS, where nobody can guess the job) gets no title, and the box stays as it is.
// THE PERSON'S OWN WORDS ARE NEVER TOUCHED: the box is kept by the form's one fill-in helper (components/raise/useAutoFill.ts, the same as Location and Contact Number): an empty box, or one still holding the suggestion, follows the type; a title the person typed, edited or cleared stays until the form is started over.
// Pure; the one place that uses it is components/raise/RaiseIncidentForm.tsx.
import { JOB_TITLE_MAX } from "./raise-rules";

const norm = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

const SAP_PASSWORD_TYPE = "sap password/authentication";

/** Incident type (as the list names it) -> the title to start from. Keep every text within JOB_TITLE_MAX (the test checks). */
const SUGGESTIONS: Readonly<Record<string, string>> = {
  "epms password": "EPMS password reset needed",
  "bams": "BAMS attendance problem",
  "biometric": "BAMS attendance problem", // the old name of BAMS (lib/bams-type.ts)
  "cctv": "CCTV camera not working",
  "dsp.com applications": "DSP.com application not working",
  "ess password": "ESS password reset needed",
  "ilink installation": "iLink installation needed",
  "infrastructure": "Infrastructure problem",
  "internet": "Internet (Google) not working", // Internet means Google only for C&IT (lib/list-options.ts)
  "jagriti": "Jagriti application problem",
  "network": "No network on PC",
  "new desktop": "New desktop PC required",
  "payroll": "Payroll application problem",
  "pc & peripherals": "PC or peripheral not working",
  "power": "Power supply problem",
  "printers": "Printer not working",
  "process control": "Process control system problem",
  "sail.in": "sail.in website not opening",
  "sap connectivity": "SAP connection problem",
  "sap functional": "SAP functional problem",
  "sap functional - bi": "SAP BI report problem",
  "sap functional - co": "SAP CO problem",
  "sap functional - fi": "SAP FI problem",
  "sap functional - mm/srm": "SAP MM/SRM problem",
  "sap functional - pm": "SAP PM problem",
  "sap functional - pp": "SAP PP problem",
  "sap functional - qm": "SAP QM problem",
  "sap functional - re": "SAP RE problem",
  "sap functional - sd": "SAP SD problem",
  "sap gui installation": "SAP GUI installation needed",
  "sap password/authentication": sapPasswordTitle(undefined), // the generic start; the choice made on the form refines it (suggestJobTitle)
  "sap portal": "SAP portal not opening",
  "sap-change mgmt(tr)": "SAP transport request (TR) issue",
  "sap-role mgmt": "SAP role change needed",
  "sap-user access mgmt": "SAP user access needed",
  "sbi payment gateway": "SBI payment gateway problem",
  "security": "IT security issue",
  "srm portal": "SRM portal problem",
  "vc support": "Video conference support needed",
  "vpn": "VPN not connecting",
  "web application development": "New web application request",
  "webmail": "Webmail not working",
  "windows activation": "Windows activation needed",
  "windows mail": "Windows mail not working",
};

/** What the person has said about the SAP ID so far (the two boxes of the SAP step of the form): the kind of ID, and for an ID that is not a SAIL P/No, what is wanted. */
export interface SapChoice { mode?: string; action?: string }

/**
 * SAP PASSWORD follows what the person chose (my request, 2027-01-02): an ID that is a SAIL P/No can only be RESET, never just unlocked; an ID that is not a SAIL P/No is either only unlocked or reset and unlocked, as the person picks. Until the person has said, the title names both.
 * (The stored words of the choice are those of the form: mode "single" / "multi", action "unlock_only" / "reset_and_unlock".)
 */
function sapPasswordTitle(c: SapChoice | undefined): string {
  if (c?.mode === "single") return "SAP password reset needed";
  if (c?.mode === "multi" && c.action === "unlock_only") return "SAP ID unlock needed";
  if (c?.mode === "multi" && c.action === "reset_and_unlock") return "SAP password reset and ID unlock";
  return "SAP password reset or unlock";
}

/** The title to start from for this incident type (and, for SAP PASSWORD, for what was chosen about the ID), or "" when there is none. */
export function suggestJobTitle(typeName: unknown, sap?: SapChoice): string {
  const key = norm(typeName);
  return (key === SAP_PASSWORD_TYPE ? sapPasswordTitle(sap) : (SUGGESTIONS[key] ?? "")).slice(0, JOB_TITLE_MAX);
}

export const SUGGESTED_TITLES: readonly string[] = [...Object.values(SUGGESTIONS), "SAP password reset needed", "SAP ID unlock needed", "SAP password reset and ID unlock"];
