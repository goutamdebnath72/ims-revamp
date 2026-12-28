import { ticketNoProblem } from "dsp-shared/ticketNo";
import { isBamsTypeName } from "@/lib/bams-type";
import { otherPersonNumberProblem } from "@/lib/raise-contact";
import type {
  FieldValidationContext,
  RaiseIncidentFormData,
} from "@/components/raise/types";
import {
  DEPT_PAX_REGEX,
  EXECUTIVE_CUG_REGEX,
  JOB_TITLE_MAX,
  SAIL_PNO_PATTERN,
} from "@/lib/raise-rules";

/** `pill` is the look of the sliding pill behind the chosen priority (dsp-shared/SlideTrack), `text` the colour of its words. */
export const priorities = [
  {
    value: "Low",
    label: "Low",
    hint: "Minor inconvenience",
    dot: "bg-sky-500 shadow-[0_0_0.5rem_rgb(14_165_233/0.7)] dark:bg-sky-400",
    pill: "border-sky-500/50 bg-sky-500/15 ring-1 ring-sky-500/30 dark:border-sky-400/55 dark:bg-sky-400/20",
    text: "text-sky-900 dark:text-sky-100",
  },
  {
    value: "Medium",
    label: "Medium",
    hint: "Standard workflow impact",
    dot: "bg-amber-500 shadow-[0_0_0.5rem_rgb(245_158_11/0.7)] dark:bg-amber-400",
    pill: "border-amber-500/50 bg-amber-500/15 ring-1 ring-amber-500/30 dark:border-amber-400/55 dark:bg-amber-400/20",
    text: "text-amber-900 dark:text-amber-100",
  },
  {
    value: "High",
    label: "High",
    hint: "Urgent operational blocker",
    dot: "bg-rose-500 shadow-[0_0_0.5rem_rgb(244_63_94/0.7)] dark:bg-rose-400",
    pill: "border-rose-500/50 bg-rose-500/15 ring-1 ring-rose-500/30 dark:border-rose-400/55 dark:bg-rose-400/20",
    text: "text-rose-900 dark:text-rose-100",
  },
] as const;

export const initialFormState: RaiseIncidentFormData = {
  incidentType: "",
  affectedTicketNo: "",
  priority: "Medium",
  department: "",
  location: "",
  contactNumber: "",
  areaPax: "",
  areaPaxConfirmed: false,
  jobTitle: "",
  description: "",
};

export const panelGlassClass =
  "relative overflow-hidden rounded-[1.75rem] border border-sky-500/20 bg-gradient-to-br from-sky-50/90 via-white/90 to-white/95 p-5 shadow-[0_1px_0_rgb(255_255_255/0.85)_inset,0_1.1rem_2.5rem_-1rem_rgb(3_105_161/0.18)] backdrop-blur-xl sm:p-6 dark:border-sky-400/22 dark:from-sky-950/65 dark:via-[#0d2236]/92 dark:to-[#071522]/95 dark:shadow-[0_1px_0_rgb(255_255_255/0.1)_inset,0_1.35rem_3rem_-1rem_rgb(0_0_0/0.72)]";

// The contact-number and SAIL P/No rules live in lib/raise-rules.ts, shared with the server (app/api/incidents/route.ts).
export { EXECUTIVE_CUG_REGEX, DEPT_PAX_REGEX, SAIL_PNO_PATTERN };

export function isConnectivityIncidentType(typeName?: string | null): boolean {
  const n = String(typeName ?? "")
    .trim()
    .toLowerCase();
  if (!n) return false;
  return (
    n === "network" ||
    n === "internet" ||
    n.includes("dsp.com") ||
    n.includes("sail.in") ||
    n.includes("sap connectivity") ||
    n.includes("ilink")
  );
}

/** The BAMS type (formerly "Biometric"): its self-check is the Biometric troubleshooter. The name rule lives once in lib/bams-type.ts. */
export function isBiometricIncidentType(typeName?: string | null): boolean {
  return isBamsTypeName(typeName);
}

/** The CCTV type (camera views not showing): its self-check is lib/cctv-triage.ts. Any type whose name has "cctv" in it. */
export function isCctvIncidentType(typeName?: string | null): boolean {
  return String(typeName ?? "").toLowerCase().includes("cctv");
}

/** The SRM Portal and EPMS Password types: their checks are lib/srm-triage.ts and lib/epms-triage.ts (a password change needs no incident). Defined there; re-exported for the form. */
export { isSrmIncidentType } from "@/lib/srm-triage";
export { isEpmsIncidentType } from "@/lib/epms-triage";
export { isSapGuiInstallIncidentType } from "@/lib/sap-gui";

export function validateRaiseField(
  name: string,
  value: string,
  ctx: FieldValidationContext
): string {
  switch (name) {
    case "contactNumber":
      if (!value) return "Required.";
      if (ctx.isExecutive) {
        return EXECUTIVE_CUG_REGEX.test(value)
          ? ""
          : "Enter a valid 10-digit executive CUG mobile number.";
      }
      if (ctx.raisedForOther) return otherPersonNumberProblem(false, true, value);
      return DEPT_PAX_REGEX.test(value) || EXECUTIVE_CUG_REGEX.test(value)
        ? ""
        : "Enter a valid 5-digit Dept PAX No. starting with 4, or a 10-digit executive CUG No.";
    case "affectedTicketNo":
      if (!value) return "Required.";
      if (value === ctx.userTicketNo) {
        return "You cannot raise an ESS password reset request for yourself.";
      }
      return ticketNoProblem(value);
    case "affectedTicketNoInput":
      if (!value) return "Required.";
      if (!ctx.foundUser) return "A valid 6-digit employee must be found.";
      return "";
    case "jobTitle":
      if (!value) return "Required.";
      if (value.length > JOB_TITLE_MAX) return `Job Title cannot exceed ${JOB_TITLE_MAX} characters.`;
      return "";
    case "incidentType":
      if (!value) return "Required.";
      if (
        value.toLowerCase().includes("sap password") &&
        ctx.sapUserMode === "single" &&
        !ctx.userSailPNo
      ) {
        return "You must have a SAIL P/No in your profile for a Single User SAP account.";
      }
      return "";
    case "sapMultiUserId":
      if (!value) return "Please enter your Group User SAP ID.";
      if (
        SAIL_PNO_PATTERN.test(value) ||
        (ctx.userSailPNo &&
          value.toLowerCase() === ctx.userSailPNo.trim().toLowerCase())
      ) {
        return "Group User SAP ID cannot match a SAIL Personal Number.";
      }
      return "";
    case "location":
    case "description":
    case "department":
      return value ? "" : "Required.";
    default:
      return "";
  }
}
