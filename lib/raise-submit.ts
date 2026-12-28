// lib/raise-submit.ts
//
// WHAT HAPPENS WHEN "Raise" IS PRESSED on the Raise form, taken out of RaiseIncidentForm so the rules can be read and tested alone (the form used to hold them in one 150-line handler).
// Two pure steps, both guarded by lib/raise-submit.test.ts:
//   submitProblems(input)  the checks, in the order the three cards open: the first card (type, priority, department, place, and what each kind of incident needs besides), then the job title and description,
//                          then the contact number and the area PAX. It stops at the first card that has a problem, so a person is shown only what to fix there. `ready` is true only when nothing is left to fix.
//   buildPayload(input)    what is sent to the server: the trimmed fields, the executive's confirmed area PAX, the "listed in the PAX directory" tick, and the SAP / connectivity / biometric lines added to the description.
// It knows nothing of React or of the screen.
import { areaPaxProblem, areaPaxToKeep } from "./raise-area-pax";
import { contactAnswerProblems, contactPaxLine, paxIsListed, type PaxAnswers } from "./raise-pax-answers";
import { callerProblem } from "./outside-caller";
import { validateRaiseField } from "@/components/raise/constants";
import type {
  FieldValidationContext,
  RaiseIncidentFormData,
  RaiseIncidentPayload,
  SapMultiAction,
  SapMultiLockStatus,
  SapUserMode,
} from "@/components/raise/types";

export interface SubmitInput {
  formData: RaiseIncidentFormData;
  ctx: FieldValidationContext;
  isExecutive: boolean;
  /** An administrator raising for another person: that person's ticket must be valid. */
  forOtherByAdmin: boolean;
  affectedTicketNoInput: string;
  /** The admin raises for a caller who is not a DSP employee (lib/outside-caller.ts): I take the name and organisation in place of the ticket. */
  outsideCaller?: { name: string; org: string } | null;
  isSapIncidentType: boolean;
  sapUserMode: SapUserMode;
  sapSingleConfirmed: boolean;
  sapMultiUserId: string;
  isCheckingSapId: boolean;
  sapIdBlockedByDirectory: boolean;
  sapMultiLockStatus: SapMultiLockStatus;
  sapMultiAction: SapMultiAction;
  isConnectivityType: boolean;
  connectivityReady: boolean;
  isBiometricType: boolean;
  biometricReady: boolean;
  isCctvType: boolean;
  cctvReady: boolean;
  /** The SRM Portal or EPMS Password type, whose one question (lib/need-check.ts) must be answered first. */
  isNeedCheckType?: boolean;
  needCheckReady?: boolean;
  isCard2Unlocked: boolean;
  isCard3Unlocked: boolean;
  /** What was ticked under the number, and whether the incident is about somebody else (then the availability question is not asked: lib/raise-pax-answers.ts). */
  paxAnswers?: PaxAnswers;
  paxHere?: readonly string[];
  raisedForOther?: boolean;
}

export interface PayloadInput {
  formData: RaiseIncidentFormData;
  isExecutive: boolean;
  /** The department PAX numbers on offer for the place, and what the person ticked under the number (lib/raise-pax-answers.ts); `raisedForOther`: the incident is about somebody else, so only the PAX question is asked. */
  paxHere: readonly string[];
  paxAnswers: PaxAnswers;
  raisedForOther?: boolean;
  isSapIncidentType: boolean;
  sapUserMode: SapUserMode;
  sapMultiUserId: string;
  sapMultiLockStatus: SapMultiLockStatus;
  sapMultiAction: SapMultiAction;
  /** The signed-in person's SAIL personal number, named in a single-user SAP request. */
  userSailPNo?: string | null;
  isConnectivityType: boolean;
  connectivitySummaryLines: readonly string[];
  isBiometricType: boolean;
  biometricSummaryLines: readonly string[];
  isCctvType: boolean;
  cctvSummaryLines: readonly string[];
  isNeedCheckType?: boolean;
  needCheckSummaryLines?: readonly string[];
  /** The person an administrator raises for (the one found by ticket), when there is one. */
  affectedUserId?: string;
  /** The caller who is not a DSP employee, when the admin raises for one: I let the server build the "Job from" line from the two parts. */
  outsideCaller?: { name: string; org: string } | null;
}

/** Every text field trimmed, as it is checked and sent. */
export function trimmedForm(f: RaiseIncidentFormData): RaiseIncidentFormData {
  return {
    incidentType: f.incidentType.trim(),
    affectedTicketNo: f.affectedTicketNo.trim(),
    priority: f.priority.trim(),
    department: f.department.trim(),
    location: f.location.trim(),
    contactNumber: f.contactNumber.trim(),
    areaPax: f.areaPax.trim(),
    areaPaxConfirmed: f.areaPaxConfirmed,
    jobTitle: f.jobTitle.trim(),
    description: f.description.trim(),
  };
}

export function submitProblems(input: SubmitInput): { errors: Record<string, string>; ready: boolean } {
  const { ctx } = input;
  const errors: Record<string, string> = {};
  const trimmed = trimmedForm(input.formData);

  // ---- the first card
  const card1Keys: Array<Exclude<keyof RaiseIncidentFormData, "areaPax" | "areaPaxConfirmed">> = ["incidentType", "priority", "department", "location"];
  if (trimmed.incidentType?.toLowerCase() === "ess password") card1Keys.push("affectedTicketNo");
  // a caller who is not a DSP employee has no department to give, so I send none (lib/raise-department.ts "none")
  if (input.forOtherByAdmin && input.outsideCaller) card1Keys.splice(card1Keys.indexOf("department"), 1);
  for (const key of card1Keys) {
    const error = validateRaiseField(key, trimmed[key], ctx);
    if (error) errors[key] = error;
  }

  if (input.isSapIncidentType && !input.sapUserMode) {
    errors.sapUserMode = "Please select Single User (SAIL P/No) or Group User (Shared ID).";
  }
  if (input.isSapIncidentType && input.sapUserMode === "single" && !input.sapSingleConfirmed) {
    errors.sapSingleConfirmed = "Please confirm the Single User SAP security policy before submitting.";
  }
  if (input.isSapIncidentType && input.sapUserMode === "multi") {
    const sapIdErr = validateRaiseField("sapMultiUserId", input.sapMultiUserId.trim(), ctx);
    if (sapIdErr) {
      errors.sapMultiUserId = sapIdErr;
    } else if (input.isCheckingSapId) {
      errors.sapMultiUserId = "Verifying SAP ID against SAIL directory, please wait...";
    } else if (input.sapIdBlockedByDirectory) {
      errors.sapMultiUserId = "This ID matches an employee's SAIL Personal Number and cannot be used here.";
    }
    if (input.sapMultiLockStatus !== "locked") {
      errors.sapMultiLockStatus = "The SAP ID must show locked (in red) on the SAP sign-in screen before submitting.";
    }
    if (input.sapMultiLockStatus === "locked" && input.sapMultiAction !== "unlock_only" && input.sapMultiAction !== "reset_and_unlock") {
      errors.sapMultiAction = "Please select whether the admin should only unlock the ID or reset password and unlock.";
    }
  }
  if (input.forOtherByAdmin && input.outsideCaller) {
    const callerErr = callerProblem(input.outsideCaller.name, input.outsideCaller.org);
    if (callerErr) errors.callerName = callerErr;
  } else if (input.forOtherByAdmin) {
    const affectedErr = validateRaiseField("affectedTicketNoInput", input.affectedTicketNoInput.trim(), ctx);
    if (affectedErr) errors.affectedTicketNoInput = affectedErr;
  }
  if (input.isConnectivityType && !input.connectivityReady) {
    errors.connectivityCheck = "Please complete the quick connectivity check (or choose Request Visit Directly) before proceeding.";
  }
  if (input.isBiometricType && !input.biometricReady) {
    errors.biometricCheck = "Please complete the Biometric self-check (or choose Skip & Raise Directly) before proceeding.";
  }
  if (input.isCctvType && !input.cctvReady) {
    errors.cctvCheck = "Please answer the CCTV camera check questions (or choose Request Visit Directly) before proceeding.";
  }
  if (input.isNeedCheckType && !input.needCheckReady) {
    errors.needCheck = "Please answer the question above before proceeding.";
  }
  if (!input.isCard2Unlocked || Object.keys(errors).length > 0) return { errors, ready: false };

  // ---- the second card
  const jobTitleErr = validateRaiseField("jobTitle", trimmed.jobTitle, ctx);
  if (jobTitleErr) errors.jobTitle = jobTitleErr;
  const descErr = validateRaiseField("description", trimmed.description, ctx);
  if (descErr) errors.description = descErr;
  if (!input.isCard3Unlocked || Object.keys(errors).length > 0) return { errors, ready: false };

  // ---- the third card
  const contactErr = validateRaiseField("contactNumber", trimmed.contactNumber, ctx);
  if (contactErr) errors.contactNumber = contactErr;
  if (!input.outsideCaller) {
    const said = contactAnswerProblems(input.isExecutive, trimmed.contactNumber, input.paxAnswers ?? { active: null, available: null }, input.paxHere ?? [], Boolean(input.raisedForOther));
    if (said.active) errors.paxActive = said.active;
    if (said.available) errors.paxAvailable = said.available;
  }
  const areaErr = areaPaxProblem(input.isExecutive, trimmed.areaPax, trimmed.areaPaxConfirmed);
  if (areaErr) errors.areaPax = areaErr;
  return { errors, ready: Object.keys(errors).length === 0 };
}

export function buildPayload(input: PayloadInput): RaiseIncidentPayload {
  const trimmed = trimmedForm(input.formData);
  // An executive's confirmed-working area PAX goes with the incident; nothing else of it does (lib/raise-area-pax.ts).
  const { areaPax: typedArea, areaPaxConfirmed: tickedArea, ...rest } = trimmed;
  const keptArea = areaPaxToKeep(input.isExecutive, typedArea, tickedArea);
  const payload: RaiseIncidentPayload = {
    ...rest,
    ...(keptArea ? { areaPax: keptArea, areaPaxConfirmed: true } : {}),
    paxListed: paxIsListed(input.isExecutive, rest.contactNumber, rest.location, input.paxHere, input.paxAnswers),
  };
  // a caller who is not a DSP employee was never asked the two questions (the administrator speaks with them)
  const paxLine = input.outsideCaller ? "" : contactPaxLine(input.isExecutive, rest.contactNumber, input.paxHere, input.paxAnswers, Boolean(input.raisedForOther));
  if (paxLine) payload.description = `${payload.description}\n\n${paxLine}`;
  if (input.isSapIncidentType && input.sapUserMode) {
    payload.sapUserMode = input.sapUserMode;
    if (input.sapUserMode === "multi") {
      payload.sapMultiUserId = input.sapMultiUserId.trim();
      payload.sapMultiLockStatus = input.sapMultiLockStatus;
      payload.sapMultiAction = input.sapMultiAction;
    }
    const multiActionLabel =
      input.sapMultiAction === "unlock_only"
        ? "Just unlock the ID (user will use existing password)"
        : "Reset password & unlock the ID (user unsure of current password)";
    const sapDetails =
      input.sapUserMode === "single"
        ? `Single User (SAIL P/No: ${input.userSailPNo ?? "from profile"})`
        : `Group User (SAP Sign-in ID: ${input.sapMultiUserId.trim().toLowerCase()} | SAP Screen Status: Locked in Red | Requested Action: ${multiActionLabel})`;
    payload.description = `${payload.description}\n\nSAP Account Type: ${sapDetails}`;
  }
  if (input.isConnectivityType && input.connectivitySummaryLines.length > 0) {
    payload.description = `${payload.description}\n\n${input.connectivitySummaryLines.join("\n")}`;
  }
  if (input.isBiometricType && input.biometricSummaryLines.length > 0) {
    payload.description = `${payload.description}\n\n${input.biometricSummaryLines.join("\n")}`;
  }
  if (input.isCctvType && input.cctvSummaryLines.length > 0) {
    payload.description = `${payload.description}\n\n${input.cctvSummaryLines.join("\n")}`;
  }
  if (input.isNeedCheckType && input.needCheckSummaryLines && input.needCheckSummaryLines.length > 0) {
    payload.description = `${payload.description}\n\n${input.needCheckSummaryLines.join("\n")}`;
  }
  if (input.affectedUserId) payload.affectedUserId = input.affectedUserId;
  if (input.outsideCaller) {
    payload.callerName = input.outsideCaller.name.trim();
    payload.callerOrg = input.outsideCaller.org.trim();
  }
  return payload;
}
