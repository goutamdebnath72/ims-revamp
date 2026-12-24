// lib/bams-attendance.ts
//
// THE TWO ATTENDANCE PROBLEMS OF THE BIOMETRIC (BAMS) TYPE, written once (the owner, 2026-12-11). Pure: no screen, no database.
// The Biometric self-check (components/raise/biometric/BiometricTroubleshooter.tsx) began with three portal problems (sign-in page, sign-in failure, OTP). People also raise two problems about the attendance itself, and the administrator's reply to both is always the same two-step advice, so the person now gets it BEFORE raising, and the log carries it to the administrator:
//   1. "The portal shows me Absent, but I was present"   -> the HOD can rectify any anomaly in attendance -> if still wrong: Mr. Rakesh Ojha (C&IT).
//   2. "The face-reading machine has a problem"           -> (a) it captured my attendance, but the portal does not show it: the data is safe in the machine and comes to the server when the network link is back, ring the machine in-charge of the vendor -> (b) the time of the machine is wrong, or (c) any other machine fault: ring the same in-charge
//                                                           -> if still not solved: Mr. Rakesh Ojha (C&IT).
// Nothing here moves the incident: it can always be raised afterwards (the log says what the person was already told).
// The screen pieces are in components/raise/biometric/BamsAttendanceChecks.tsx. The phone numbers live here and nowhere else.

/** A person to ring: the name, where they work, the mobile number. */
export interface BamsContact {
  name: string;
  role: string;
  mobile: string;
  /** A DSP officer's ticket number: his CURRENT designation is then read from the database and shown next to the name (dsp-shared/designation (src/designation.ts)). Never write a designation here. */
  ticketNo?: string;
}

/** C&IT's own contact for BAMS attendance, the last step of both problems. */
export const BAMS_CIT_CONTACT: BamsContact = { name: "Mr. Rakesh Ojha", role: "C&IT", mobile: "9434792593", ticketNo: "498880" };

/** The in-charge of the face-reading machines on the vendor's side, the first step of the machine problems. */
export const BAMS_VENDOR_CONTACT: BamsContact = { name: "Mr. Pavan Rathi", role: "in-charge of the biometric machines, vendor side", mobile: "7042903160" };

/** "Mr. Rakesh Ojha (C&IT), mobile 9434792593" */
export function contactText(c: BamsContact): string {
  return `${c.name} (${c.role}), mobile ${c.mobile}`;
}

/** What the person answers about the step they were advised to take: it worked, or the problem is still there. */
export type BamsStepAnswer = "" | "resolved" | "still";

/** The machine problems the person can pick. */
export type MachineProblem = "" | "not_in_portal" | "time_mismatch" | "other";

export const MACHINE_PROBLEMS: ReadonlyArray<{ value: Exclude<MachineProblem, "">; title: string; note: string }> = [
  { value: "not_in_portal", title: "Captured by the machine, not shown in the portal", note: "The machine accepted my face, but the attendance does not appear in the BAMS portal." },
  { value: "time_mismatch", title: "Time mismatch", note: "The time on the machine, or the punch time in the portal, is wrong." },
  { value: "other", title: "Any other machine problem", note: "The machine does not recognise my face, does not respond, or shows an error." },
];

// ——— Problem 1: the portal shows Absent ———

export const HOD_HEADLINE = "Your HOD has the authority to rectify any anomaly in your attendance.";
export const HOD_ASK = "Please ask your HOD to correct it.";
export const HOD_QUESTION = "Has your HOD corrected it?";

/** The advice after the HOD did not set it right. It ends with a colon: the screen shows the person to contact (name, place, mobile number) right below it. */
export function afterHodAdvice(): string {
  return "It is expected that you have already consulted your HOD. If you are still facing the issue, you may contact:";
}

// ——— Problem 2: the face-reading machine ———

/** The advice for a punch the machine captured but the portal does not show: the reason first, then the assurance, then whom to ring. Numbered by the screen. */
export const NOT_IN_PORTAL_POINTS: readonly string[] = [
  "The machine has probably lost its network connection to the server for the time being.",
  "Since the machine has captured your attendance, it is stored in the machine's memory.",
  "When the machine reconnects to the server, all the stored data will be retrieved automatically, so your attendance record will not be lost.",
];

/** The line that sends the person to the vendor's in-charge (the same for every machine problem; for a time mismatch it adds what to ask). It ends with a colon: the contact is shown right below it. */
export function vendorAdvice(problem: Exclude<MachineProblem, "">): string {
  return problem === "time_mismatch" ? "To get the time of the machine checked, please contact:" : "Please contact:";
}

/** The advice after the vendor's in-charge did not solve it: C&IT's contact only (shown right below, like the others). */
export function afterVendorAdvice(): string {
  return "You may contact:";
}

// ——— The log (what the administrator reads) ———

const HEADER = "=== Guided Biometric Self-Check (Sequential Log) ===";

/** The log for "shows Absent", written once the person says the HOD has not corrected it. */
export function absentLog(): string[] {
  return [
    HEADER,
    "1. Symptom Selected: The BAMS portal shows Absent (a wrong attendance) for a day on which the person was present.",
    "2. HOD Advice Shown: The HOD has the authority to rectify any anomaly in attendance.",
    "3. HOD Consulted: The person says the HOD has not corrected it.",
    `RESULT: The person was advised to contact ${contactText(BAMS_CIT_CONTACT)}, and still raised this incident.`,
  ];
}

const MACHINE_SYMPTOM: Record<Exclude<MachineProblem, "">, string> = {
  not_in_portal: "The face-reading machine captured the attendance, but the BAMS portal does not show it.",
  time_mismatch: "Time mismatch on the face-reading machine (machine time or punch time is wrong).",
  other: "Another problem with the face-reading machine (face not recognised, no response or an error).",
};

/** The log for the machine problems, written once the person says the vendor's in-charge has not solved it. */
export function machineLog(problem: Exclude<MachineProblem, "">): string[] {
  const advice =
    problem === "not_in_portal"
      ? "The machine stores the captured attendance and sends it to the server when its network link is back, so the record is not lost. The person was told to contact the vendor's in-charge."
      : "The person was told to contact the vendor's in-charge.";
  return [
    HEADER,
    `1. Symptom Selected: ${MACHINE_SYMPTOM[problem]}`,
    `2. Machine Advice Shown: ${advice}`,
    `3. Vendor Contacted: The person contacted ${contactText(BAMS_VENDOR_CONTACT)}; the problem is still there.`,
    `RESULT: The person was advised to contact ${contactText(BAMS_CIT_CONTACT)}, and still raised this incident.`,
  ];
}

/** The two problems that live in this file, for the symptom list of the Biometric check. */
export type AttendanceIssue = "attendance_wrong" | "machine_problem";
