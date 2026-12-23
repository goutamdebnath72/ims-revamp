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
  /** A report its author corrected: its words are erased; an empty line with this action stays only so the one correction of a round cannot be used twice, and the screen does not list it (lib/field-report.ts visibleTrail). Only the server writes it. */
  REPORT_WITHDRAWN: "Report: Withdrawn",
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
  /** Replaces "BIOMETRIC" (lib/bams-type.ts) */
  BAMS: "BAMS",
} as const;

export const DIALOG_CONTEXTS = {
  ADMIN_RESOLVE_CLOSE: "admin_resolve_close",
  USER_CLOSE: "user_close",
  /** The requestor re-opens an incident that has ended (Resolved or Closed). */
  USER_REOPEN_CLOSED: "user_reopen_closed",
  /** The admin says the solution is given (or closes the incident); the incident stays with the caller's answer to come. */
  ADMIN_SOLUTION_GIVEN: "admin_solution_given",
} as const;

export const RESOLUTION_ACTIONS = {
  RESOLVE: "resolve",
  CLOSE: "close",
  RE_OPEN: "re_open",
  /** The person who raised the incident says the support team's work solved it (stars and words): the incident becomes Resolved (lib/requestor-answer.ts). */
  USER_RESOLVE: "user_resolve",
  /** The person who raised the incident says it is NOT solved (for example the new password does not work): the incident stays open, and the admin sees the words. */
  NOT_RESOLVED: "not_resolved",
  /** The admin says HE has given the solution (he files the issue found and the solution provided): the incident stays Processed and waits for the caller to answer (lib/solution-wait.ts). */
  SOLUTION_GIVEN: "solution_given",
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

/**
 * The golden ratio, the one shape I give every wide rectangle on screen (today: the top number cards of a dashboard with fewer than 5 cards, lib/stat-card-shape.ts).
 * Where it comes from: take a line and cut it in two parts, a longer one (a) and a shorter one (b), so that the whole line is to the longer part
 * as the longer part is to the shorter one: (a + b) / a = a / b. Call that number x. Then 1 + 1/x = x, which is x * x - x - 1 = 0,
 * and its positive answer is x = (1 + sqrt(5)) / 2 = 1.6180339887... It never ends and never repeats, so I compute it and do not type it in.
 * A card with this shape is about 1.618 times as wide as it is tall. People find it calm to look at; I use it because it is a familiar, balanced shape
 * and because it is close to the shape of the standard user's own cards on a normal window (1.5 to 1.9 wide for one tall).
 */
export const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
