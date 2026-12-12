export const INCIDENT_STATUS = {
  NEW: "New",
  PROCESSED: "Processed",
  PENDING_TELECOM_ACTION: "Pending Telecom Action", // ADDED THIS
  PENDING_ETL: "Pending ETL Action",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
} as const;

export const INCIDENT_PRIORITY = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
} as const;

export const USER_ROLES = {
  ADMIN: "admin",
  SYS_ADMIN: "sys_admin",
  NETWORK_AMC: "network_amc",
  BIOMETRIC_AMC: "biometric_amc",
  ETL: "etl",
  TELECOM_USER: "telecom_user",
  STANDARD: "standard",
} as const;

export const AUDIT_ACTIONS = {
  PASSWORD_RESET: "Password Reset",
  SAP_PASSWORD_RESET: "SAP Password Reset",
  ACTION_TAKEN: "Action Taken",
  EDIT_COMMENT: "editAuditComment",
  /** The structured report of a job (lib/field-report.ts): what the issue was, and the solution provided or why none could be. Only the server writes these two. */
  REPORT_SOLVED: "Report: Solved",
  REPORT_NOT_SOLVED: "Report: Not Solved",
  /** The admin's troubleshooting by phone with the caller or a person on site (lib/troubleshooting.ts). Only the server writes it. */
  ADMIN_TROUBLESHOOTING: "Admin Troubleshooting",
  /** The admin hands the job to the Network or Biometric vendor: from this entry the vendor sees the incident (lib/troubleshooting.ts). Only the server writes it. */
  REFERRED_TO_VENDOR: "Referred to Vendor",
  /** The admin hands a general incident to the SP Admin to look after (lib/sp-admin-referral.ts). Only the server writes it. */
  REFERRED_TO_SP_ADMIN: "Referred to SP Admin",
} as const;

export const INCIDENT_TYPES = {
  ESS_PASSWORD: "ESS PASSWORD",
  NETWORK: "NETWORK",
  PC_PERIPHERALS: "PC & PERIPHERALS",
} as const;

export const DIALOG_CONTEXTS = {
  ADMIN_RESOLVE_CLOSE: "admin_resolve_close",
  USER_CLOSE: "user_close",
  USER_CONFIRM_RESOLUTION: "user_confirm_resolution",
  /** The admin closes a Resolved incident whose requestor has not answered within the waiting period (lib/closing-rules.ts). */
  ADMIN_CLOSE_UNANSWERED: "admin_close_unanswered",
  /** The requestor re-opens an incident that has been closed. */
  USER_REOPEN_CLOSED: "user_reopen_closed",
} as const;

export const RESOLUTION_ACTIONS = {
  RESOLVE: "resolve",
  CLOSE: "close",
  RE_OPEN: "re_open",
  ACCEPT_CLOSE: "accept_close",
} as const;

// New object for team names
export const TEAMS = {
  CIT: "C&IT",
  ETL: "ETL",
  TELECOM: "Telecom", // ADDED THIS
  /** A general incident the admin has handed to the SP Admin (lib/sp-admin-referral.ts). */
  SP_ADMIN: "SP Admin",
} as const;

// Controlling the number of incident will display per page in 'Search & Archive' page
export const DEFAULT_PAGE_SIZE = 10;

export const SYSTEM_INCIDENT_TYPES = [
  "SAP FUNCTIONAL",
  "SAP FUNCTIONAL - BI",
  "SAP FUNCTIONAL - CO",
  "SAP FUNCTIONAL - FI",
  "SAP FUNCTIONAL - MM/SRM",
  "SAP FUNCTIONAL - PM",
  "SAP FUNCTIONAL - PP",
  "SAP FUNCTIONAL - QM",
  "SAP FUNCTIONAL - RE",
  "SAP FUNCTIONAL - SD",
  "SAP-CHANGE MGMT(TR)",
  "SAP-ROLE MGMT",
  "SAP-USER ACCESS MGMT",
  "JAGRITI",
  "SBI PAYMENT GATEWAY",
  "WEB APPLICATION DEVELOPMENT",
] as const;
