// lib/bams-type.ts
//
// THE INCIDENT TYPE "BAMS" (Biometric Attendance Management System), written once (my rule, 2026-12-23). It replaces the old type "BIOMETRIC" in the dropdown (sql/postgres/23_bams_incident_type.sql renames it in the database, so old incidents show BAMS too).
// Everything that has to know "is this the BAMS type?" asks here: the raise form and its self-check, the Biometric AMC team's list and dashboard, the search lock, the vendor referral and report rules, the incident page. The team itself is still called "Biometric AMC" (a vendor's name, not a type).
// Pure: no screen, no database.
import { INCIDENT_TYPES } from "./constants";

/** The name as it stands in the dropdown and in the database. */
export const BAMS_TYPE_NAME = INCIDENT_TYPES.BAMS;

/** The name this type had until sql/23 has run. The code accepts it too, so the code and the rename may go live in any order; once the rename has run everywhere this entry can go. */
const BAMS_OLD_TYPE_NAME = "biometric";

/** The lower-case names of the type, for a database query (LOWER(name) IN ...). */
export const BAMS_TYPE_NAMES_LOWER: readonly string[] = [BAMS_TYPE_NAME.toLowerCase(), BAMS_OLD_TYPE_NAME];

/** Is this the BAMS type? Case and spaces do not matter. */
export function isBamsTypeName(name?: string | null): boolean {
  return BAMS_TYPE_NAMES_LOWER.includes(String(name ?? "").trim().toLowerCase());
}

/** The name of the self-check line in the raise checklist. */
export const BAMS_SELF_CHECK_LABEL = `${BAMS_TYPE_NAME} Self-Check`;
