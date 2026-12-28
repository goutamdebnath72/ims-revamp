import type { UserSummaryDTO } from "@/lib/types";
import type { LanLightsOutcome } from "@/lib/lan-lights-answer";

export interface RaiseIncidentFormData {
  incidentType: string;
  affectedTicketNo: string;
  priority: string;
  department: string;
  location: string;
  contactNumber: string;
  /** An executive's optional PAX of the affected area, and their confirmation that it is working (components/raise/AreaPaxField.tsx). */
  areaPax: string;
  areaPaxConfirmed: boolean;
  jobTitle: string;
  description: string;
}

/** What is sent: the form's answers, with the area PAX and its confirmation only when an executive gave one that works. */
export interface RaiseIncidentPayload extends Omit<RaiseIncidentFormData, "areaPax" | "areaPaxConfirmed"> {
  areaPax?: string;
  areaPaxConfirmed?: boolean;
  /** The Contact Number is a department PAX that is listed for the place (picked from the offers, or ticked): only then is it recorded as a sighting (lib/raise-pax-answers.ts). */
  paxListed?: boolean;
  affectedUserId?: string;
  /** A caller who is not a DSP employee (lib/outside-caller.ts): the name and organisation the admin typed; the server builds the incident's "Job from" line from them. */
  callerName?: string;
  callerOrg?: string;
  sapUserMode?: string;
  sapMultiUserId?: string;
  sapMultiLockStatus?: string;
  sapMultiAction?: string;
}

/** A picture the person chose to attach (optional), already shrunk to a JPEG in the browser (components/raise/prepareImage.ts; rules: lib/incident-images.ts). It is sent after the incident is created. */
export interface PreparedImage {
  /** Only to tell the pictures apart on the screen. */
  key: string;
  name: string;
  blob: Blob;
  /** An object URL of the blob, for the thumbnail; revoked when the picture is removed or the form goes. */
  url: string;
  width: number;
  height: number;
}

export interface RaiseIncidentFormProps {
  onSubmit: (payload: RaiseIncidentPayload, images: PreparedImage[]) => void;
  isSubmitting: boolean;
}

export type SapUserMode = "" | "single" | "multi";
export type SapMultiLockStatus = "" | "locked" | "not_locked";
export type SapMultiAction = "" | "unlock_only" | "reset_and_unlock";

export interface FieldValidationContext {
  isExecutive: boolean;
  userTicketNo?: string;
  userSailPNo?: string | null;
  foundUser: UserSummaryDTO | null;
  sapUserMode?: SapUserMode;
  /** The incident is about somebody else (not an outside caller): the number must be that person's own (lib/raise-contact.ts). */
  raisedForOther?: boolean;
}

export interface ConnectivityTriageState {
  isReadyToProceed: boolean;
  resolvedByUser: boolean;
  summaryLines: string[];
}

export interface ChecklistItem {
  label: string;
  done: boolean;
}

export interface ConnectivityDraftSnapshot {
  mode: "guided" | "skip_visit";
  skipConfirmed: boolean;
  skipNote: string;
  serviceStatus: {
    dsp_com: "" | "open" | "not_open" | "not_applicable";
    sap: "" | "open" | "not_open" | "not_applicable";
    ilink: "" | "open" | "not_open" | "not_applicable";
    internet: "" | "open" | "not_open" | "not_applicable";
  };
  forcedPartialFromRestart: boolean;
  restartedBeforePartial: boolean;
  sapShortcutPresent: "" | "present" | "missing";
  sapLogonEntriesStatus:
    | ""
    | "entries_present"
    | "entries_missing"
    | "dialog_not_opening";
  sapPatchOutcome: "" | "resolved" | "still_missing";
  sapPatchDownloaded: boolean;
  sapRestartOutcome: "" | "resolved" | "still_blocked";
  ilinkShortcutPresent: "" | "present" | "missing";
  partialOutcome: "" | "resolved" | "proceed";
  afterRestartOutcome: "" | "resolved" | "partial" | "still_down";
  lanLightsOutcome: LanLightsOutcome;
  tenMinWaitOutcome: "" | "resolved" | "still_down";
  /** The modem and the power at the network switch's place (lib/connectivity-power.ts); a draft saved before they existed has neither. */
  modemOutcome?: "" | "none" | "fixed" | "not_fixed";
  switchPower?: "" | "cut" | "on" | "unknown";
  /** Does the PC start properly (lib/pc-start.ts); a draft saved before the question existed has none. */
  pcStart?: "" | "ok" | "broken";
  /** The last question when every item opens (lib/dsp-pages.ts): none / Universal Search / another page, what came of the remedy, and whether SAPLIFELINE was downloaded; a draft saved before it existed has none. */
  pagesAnswer?: "" | "none" | "universal" | "other";
  pagesOutcome?: "" | "resolved" | "still";
  pagesDownloaded?: boolean;
  /** The Windows Proxy and the Clear History guides the person has opened and closed again (components/raise/shared/useGuideProgress.ts): the step that glows after a return. */
  guidesSeen?: { proxy?: boolean; history?: boolean };
}

export interface BiometricDraftSnapshot {
  mode: "guided" | "skip_visit";
  skipConfirmed: boolean;
  skipNote: string;
  issueKind: "" | "portal_not_opening" | "login_fails" | "otp_not_received" | "attendance_wrong" | "machine_problem";
  winVersion: "" | "win10_11" | "win8" | "win7";
  portalOutcome: "" | "resolved" | "still_blocked";
  /** After the last resort (another browser / a fresh Chrome). Older saved drafts do not have it. */
  lastResortOutcome?: "" | "resolved" | "still_blocked";
  accountContext: "" | "own_account" | "colleague_account";
  colleagueTargetTicket: string;
  resetAdviceAck: boolean;
  otpStep1: "" | "resolved" | "still_missing";
  otpStep2: "" | "resolved" | "still_missing";
  /** "Absent although present": did the HOD correct it (lib/bams-attendance.ts). Older saved drafts do not have the three answers below. */
  attendanceHod?: "" | "resolved" | "still";
  /** The face-reading machine problem picked, and whether the vendor's in-charge solved it. */
  machineProblem?: "" | "not_in_portal" | "time_mismatch" | "other";
  machineVendor?: "" | "resolved" | "still";
  /** The Windows Proxy and the Clear History guides closed again (Steps B and C go quiet); older drafts have none. */
  guidesSeen?: { proxy?: boolean; history?: boolean };
}

/** The answers of the CCTV self-check (lib/cctv-triage.ts), kept with the draft. */
export interface CctvDraftSnapshot {
  scope: "" | "all" | "some";
  /** "tv" was the value of an earlier version of the question; a saved draft may still hold it (read as "screen"). */
  link: "" | "pc" | "screen" | "tv";
  services: {
    dsp_com: "" | "open" | "not_open" | "not_applicable";
    sap: "" | "open" | "not_open" | "not_applicable";
    ilink: "" | "open" | "not_open" | "not_applicable";
    internet: "" | "open" | "not_open" | "not_applicable";
  };
  /** Does the PC that shows the cameras start properly (lib/pc-start.ts); a draft saved before the question existed has none. */
  pcStart?: "" | "ok" | "broken";
  viewer?: "" | "no_connect" | "no_picture";
  power?: "" | "cut" | "on" | "unknown";
  modem?: "" | "none" | "fixed" | "not_fixed";
  switchPower?: "" | "cut" | "on" | "unknown";
  /** The way out of the check (lib/self-check-way-out.ts); a draft saved before it existed has none. */
  mode?: "guided" | "skip_visit";
  skipConfirmed?: boolean;
  skipNote?: string;
}

/** The answer of the SRM Portal or EPMS Password check (lib/need-check.ts), kept with the draft. Only one of the two types is chosen at a time. */
export interface NeedDraftSnapshot {
  need: "" | "password" | "other";
}

/** The answers of the SAP GUI Installation check (lib/sap-gui.ts), kept with the draft. */
export type SapGuiDraftSnapshot = import("@/lib/sap-gui").SapGuiAnswers;

/** What the one "check before raising" slot of the form keeps: the SRM Portal / EPMS answer, or the SAP GUI Installation answers. Only one of the types is chosen at a time. */
export type CheckDraftSnapshot = NeedDraftSnapshot | SapGuiDraftSnapshot;

export interface RaiseDraftSnapshot {
  raiseFor: "self" | "other";
  affectedTicketNoInput: string;
  /** "Another User" is a caller who is not a DSP employee (drafts saved before I added this have none of these three). */
  callerKind?: "dsp" | "outside";
  callerName?: string;
  callerOrg?: string;
  formData: RaiseIncidentFormData;
  sapUserMode: SapUserMode;
  sapMultiUserId: string;
  sapMultiLockStatus: SapMultiLockStatus;
  sapMultiAction: SapMultiAction;
  sapSingleConfirmed: boolean;
  connectivity?: ConnectivityDraftSnapshot | null;
  biometric?: BiometricDraftSnapshot | null;
  cctv?: CctvDraftSnapshot | null;
  needCheck?: CheckDraftSnapshot | null;
  lastAnchor?: string | null;
}
