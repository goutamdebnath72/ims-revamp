// lib/raise-checklist.ts
//
// THE "WHAT IS LEFT" CHECKLIST on the Raise page's side panel (RaiseSidebarSummary): one line per thing the form still needs, each ticked when it is done.
// It was a 120-line block inside RaiseIncidentForm; here it is pure, so the order of the lines and the meaning of "done" can be read and tested alone (lib/raise-checklist.test.ts).
// The lines in order: [Affected Employee, when an administrator raises for another person], Incident Type, [the extra line of the incident type: Biometric Self-Check, Connectivity Triage, CCTV Self-Check, SAP, or Target Ticket No.], Department & Location, Contact Number, Job Title, Detailed Description.
import { validateRaiseField } from "@/components/raise/constants";
import { BAMS_SELF_CHECK_LABEL } from "@/lib/bams-type";
import { JOB_TITLE_MAX } from "@/lib/raise-rules";
import type { ChecklistItem, FieldValidationContext, RaiseIncidentFormData, SapMultiAction, SapMultiLockStatus, SapUserMode } from "@/components/raise/types";

export interface ChecklistInput {
  formData: RaiseIncidentFormData;
  ctx: FieldValidationContext;
  isEssPasswordType: boolean;
  isSapIncidentType: boolean;
  sapUserMode: SapUserMode;
  sapSingleConfirmed: boolean;
  sapMultiUserId: string;
  isCheckingSapId: boolean;
  sapIdBlockedByDirectory: boolean;
  sapIdVerifiedSafe: boolean;
  sapMultiLockStatus: SapMultiLockStatus;
  sapMultiAction: SapMultiAction;
  isConnectivityType: boolean;
  connectivityReady: boolean;
  isBiometricType: boolean;
  biometricReady: boolean;
  isCctvType: boolean;
  cctvReady: boolean;
  /** The SRM Portal or EPMS Password type, and the name of its check ("SRM Portal Check"). */
  isNeedCheckType?: boolean;
  needCheckLabel?: string;
  needCheckReady?: boolean;
  /** An administrator raising for another person, and whether that person has been found. */
  forOtherByAdmin: boolean;
  affectedFound: boolean;
  /** The "Another User" is a caller who is not a DSP employee: I make the first line say Caller (name and organisation given), not Affected Employee. */
  outsideCaller?: boolean;
}

export function buildChecklist(i: ChecklistInput): ChecklistItem[] {
  const { formData, ctx } = i;
  const items: ChecklistItem[] = [
    { label: "Incident Type", done: Boolean(formData.incidentType) && !validateRaiseField("incidentType", formData.incidentType, ctx) },
    i.outsideCaller
      ? { label: "Location", done: Boolean(formData.location.trim()) }
      : { label: "Department & Location", done: Boolean(formData.department && formData.location.trim()) },
    {
      label: ctx.isExecutive ? "Contact Number (CUG)" : "Contact Number (PAX / CUG)",
      done: Boolean(formData.contactNumber.trim()) && !validateRaiseField("contactNumber", formData.contactNumber.trim(), ctx),
    },
    { label: "Job Title", done: Boolean(formData.jobTitle.trim()) && formData.jobTitle.trim().length <= JOB_TITLE_MAX },
    { label: "Detailed Description", done: Boolean(formData.description.trim()) },
  ];
  if (i.isEssPasswordType) {
    items.splice(1, 0, {
      label: "Target Ticket No.",
      done: Boolean(formData.affectedTicketNo.trim()) && !validateRaiseField("affectedTicketNo", formData.affectedTicketNo.trim(), ctx),
    });
  }
  if (i.isSapIncidentType) {
    items.splice(1, 0, {
      label: i.sapUserMode === "single" ? "Security Confirmation" : i.sapUserMode === "multi" ? "Group User ID & Lock Rules" : "SAP Account Type",
      done:
        i.sapUserMode === "single"
          ? i.sapSingleConfirmed
          : i.sapUserMode === "multi"
            ? Boolean(i.sapMultiUserId.trim()) &&
              !validateRaiseField("sapMultiUserId", i.sapMultiUserId.trim(), ctx) &&
              !i.isCheckingSapId &&
              !i.sapIdBlockedByDirectory &&
              i.sapIdVerifiedSafe &&
              i.sapMultiLockStatus === "locked" &&
              (i.sapMultiAction === "unlock_only" || i.sapMultiAction === "reset_and_unlock")
            : false,
    });
  }
  if (i.isConnectivityType) items.splice(1, 0, { label: "Connectivity Triage", done: i.connectivityReady });
  if (i.isBiometricType) items.splice(1, 0, { label: BAMS_SELF_CHECK_LABEL, done: i.biometricReady });
  if (i.isCctvType) items.splice(1, 0, { label: "CCTV Self-Check", done: i.cctvReady });
  if (i.isNeedCheckType) items.splice(1, 0, { label: i.needCheckLabel || "Check", done: Boolean(i.needCheckReady) });
  if (i.forOtherByAdmin) items.unshift({ label: i.outsideCaller ? "Caller (not DSP)" : "Affected Employee", done: i.affectedFound });
  return items;
}
