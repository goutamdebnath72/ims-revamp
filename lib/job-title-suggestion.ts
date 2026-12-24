// lib/job-title-suggestion.ts
//
// THE JOB TITLE THE RAISE PAGE FILLS IN BY ITSELF, from the incident type (my request, 2026-12-24). Choosing a type puts a short, plain title in the Job Title box (at most JOB_TITLE_MAX = 35 letters), e.g. NETWORK -> "No network on PC". It is only a start: the person edits it, adds the place or the detail,
// or replaces it. The words for each type are chosen here, once; a type that is not listed (a new one, or OTHERS, where nobody can guess the job) gets no title, and the box stays as it is.
// THE PERSON'S OWN WORDS ARE NEVER TOUCHED: the box is kept by the form's one fill-in helper (components/raise/useAutoFill.ts, the same as Location and Contact Number): an empty box, or one still holding the suggestion, follows the type; a title the person typed, edited or cleared stays until the form is started over.
// Pure; the one place that uses it is components/raise/RaiseIncidentForm.tsx.
import { JOB_TITLE_MAX } from "./raise-rules";

const norm = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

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
  "sap password/authentication": "SAP password reset or unlock",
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

/** The title to start from for this incident type, or "" when there is none. */
export function suggestJobTitle(typeName: unknown): string {
  return (SUGGESTIONS[norm(typeName)] ?? "").slice(0, JOB_TITLE_MAX);
}

export const SUGGESTED_TITLES: readonly string[] = Object.values(SUGGESTIONS);
