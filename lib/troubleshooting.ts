// lib/troubleshooting.ts
//
// NO REFERRAL WITHOUT CONCRETE TROUBLESHOOTING (the owner, 2026-12-12). Pure: no screen, no database.
// The rule: an admin or super-admin may hand a job to another department (Telecom, ETL) or to a vendor (Network, Biometric) only when the incident holds troubleshooting that is concrete:
//   (a) the person who raised it ran the guided self-check of its type to the end (it has steps and a conclusion; lib/raise-journey.ts reads it back from the description), or
//   (b) the ADMIN did it on the phone with the person (or somebody on site) and recorded it: who was on the line, the checks done together (Yes / No / N/A) and what was found.
// A person who skipped the self-check ("Request Visit Directly" / "Skip & Raise Directly"), left it without a conclusion, or raised a type that has no self-check (PC & Peripherals) leaves (b) as the only way. The admin cannot bypass it: the referral buttons stay off, and the server refuses the referral (lib/incident-update-rules.ts).
// The admin's record is one audit entry (action "Admin Troubleshooting"), written by the server from structured fields, so the department or vendor that receives the job reads exactly what was done.
// The two vendors see an incident only once the admin has referred it to them: an audit entry "Referred to Vendor". Incidents raised before VENDOR_GATE_FROM stay visible to them as they were.
// The vagueness of the free-text part ("what was found") is judged by lib/remark-review.ts. The screens: components/incident/action/AdminTroubleshootForm.tsx and ActionPanel.tsx.

import { AUDIT_ACTIONS, INCIDENT_TYPES, RESOLUTION_ACTIONS } from "./constants";
import { BAMS_TYPE_NAME, isBamsTypeName } from "./bams-type";
import { parseDescription, type CheckKind } from "./raise-journey";

export type Answer = "Yes" | "No" | "N/A";
export const ANSWERS: readonly Answer[] = ["Yes", "No", "N/A"];

export type ReferralKind = "telecom" | "etl" | "network_vendor" | "biometric_vendor";

/** Where each type can be referred, and which self-check the person could have run for it. */
interface TypeRule { match: (typeName: string) => boolean; key: "network" | "pc" | "biometric"; selfCheck: CheckKind | null; referrals: ReferralKind[]; title: string }
const lower = (v: unknown) => String(v ?? "").trim().toLowerCase();
const RULES: TypeRule[] = [
  { match: (t) => t === lower(INCIDENT_TYPES.NETWORK), key: "network", selfCheck: "connectivity", referrals: ["telecom", "network_vendor"], title: "Network" },
  { match: (t) => t === lower(INCIDENT_TYPES.PC_PERIPHERALS), key: "pc", selfCheck: null, referrals: ["etl"], title: "PC & Peripherals" },
  { match: (t) => isBamsTypeName(t), key: "biometric", selfCheck: "biometric", referrals: ["biometric_vendor"], title: BAMS_TYPE_NAME },
];
const ruleOf = (typeName: string | null | undefined): TypeRule | null => RULES.find((r) => r.match(lower(typeName))) ?? null;

export const referralsOf = (typeName: string | null | undefined): ReferralKind[] => ruleOf(typeName)?.referrals ?? [];
export const requiresTroubleshooting = (typeName: string | null | undefined): boolean => ruleOf(typeName) !== null;

/** The questions the admin asks on the phone, for each type (answered Yes / No / N/A). */
export const CHECKLISTS: Record<"network" | "pc" | "biometric", string[]> = {
  network: [
    "The PC starts and the desktop appears",
    "The LAN cable is fixed firmly at the PC and at the wall socket",
    "The link light at the PC's LAN port is on",
    "The intranet (www.dsp.com) opens",
    "SAP opens",
    "Internet sites open",
  ],
  pc: [
    "The PC powers on (lights or fan)",
    "Windows starts and the desktop appears",
    "The power, display, keyboard and mouse cables are fixed firmly",
    "The fault stays with another power socket",
    "The faulty peripheral works on another PC",
  ],
  biometric: [
    "The machine is powered on and shows its screen",
    "The machine shows the date and time correctly",
    "The machine accepts the finger or card",
    "The network cable at the machine is fixed firmly",
    "Other people have the same problem at this machine",
  ],
};

export const checklistOf = (typeName: string | null | undefined): string[] | null => {
  const r = ruleOf(typeName);
  return r ? CHECKLISTS[r.key] : null;
};

// ---------------------------------------------------------------- the admin's record

export interface AdminRecord {
  /** who was on the line */
  contactName: string;
  contactPhone: string;
  checks: { question: string; answer: Answer }[];
  /** what was found, in words */
  found: string;
}

const MAX_FOUND = 2000;
const words = (t: string): string[] => t.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const FILLER = new Set("ok okay fine done checked tested all good same as before problem issue is was are the a an it this that no yes not working work".split(" "));
const substantive = (t: string): number => words(t).filter((w) => !FILLER.has(w)).length;
const oneLine = (t: string): string => String(t ?? "").replace(/\s+/g, " ").trim();
export const tidyFound = (t: string): string => String(t ?? "").replace(/\r/g, "").replace(/\n{2,}/g, "\n").trim();

/** The wording rule for "what was found" (the AI review of lib/remark-review.ts comes after this one). */
export function foundProblem(text: string | null | undefined): string | null {
  const t = tidyFound(text ?? "");
  if (t.length > MAX_FOUND) return `At most ${MAX_FOUND} characters.`;
  if (words(t).length < 6 || t.length < 25 || substantive(t) < 3) return "Say what you found with the person (at least 6 words): which part is faulty or behaving wrongly, and how you know.";
  return null;
}

/** Why this record cannot be saved yet, or null when it is complete. `typeName` fixes the questions that must be answered. */
export function adminRecordProblem(rec: Partial<AdminRecord> | null | undefined, typeName: string | null | undefined): string | null {
  const list = checklistOf(typeName);
  if (!list) return "This type of incident has no troubleshooting record.";
  if (!rec) return "Fill in the troubleshooting record.";
  const name = oneLine(rec.contactName ?? "");
  if (words(name).length < 1 || name.length < 3) return "Write the name of the person you were on the phone with.";
  if (!/^\d{5,10}$/.test(oneLine(rec.contactPhone ?? ""))) return "Write the phone number of that person (5 digits PAX or 10 digits mobile).";
  const given = new Map((rec.checks ?? []).map((c) => [c.question, c.answer]));
  const missing = list.filter((q) => !ANSWERS.includes(given.get(q) as Answer));
  if (missing.length > 0) return `Answer every check (${missing.length} left): "${missing[0]}".`;
  return foundProblem(rec.found);
}

/** The words stored in the audit entry (the server builds them from the fields; the questions come from the list of the type, never from the client). */
export function adminRecordComment(rec: AdminRecord, typeName: string | null | undefined): string {
  const list = checklistOf(typeName) ?? [];
  const given = new Map(rec.checks.map((c) => [c.question, c.answer]));
  return [
    `On the phone with: ${oneLine(rec.contactName)} (${oneLine(rec.contactPhone)})`,
    "Checked together:",
    ...list.map((q) => `- ${q}: ${given.get(q) ?? "N/A"}`),
    `What was found: ${tidyFound(rec.found)}`,
  ].join("\n");
}

export const isAdminRecordAction = (action: string | null | undefined): boolean => action === AUDIT_ACTIONS.ADMIN_TROUBLESHOOTING;

/** Reads a record back from an audit entry; null when it is no record or does not follow the format. */
export function parseAdminRecord(entry: { action: string; comment: string }): AdminRecord | null {
  if (!isAdminRecordAction(entry.action)) return null;
  const lines = String(entry.comment ?? "").split("\n");
  const head = /^On the phone with: (.*) \((\d{5,10})\)$/.exec(lines[0] ?? "");
  if (!head || lines[1] !== "Checked together:") return null;
  const checks: AdminRecord["checks"] = [];
  let i = 2;
  for (; i < lines.length && lines[i].startsWith("- "); i++) {
    const m = /^- (.*): (Yes|No|N\/A)$/.exec(lines[i]);
    if (!m) return null;
    checks.push({ question: m[1], answer: m[2] as Answer });
  }
  const rest = lines.slice(i).join("\n");
  if (!rest.startsWith("What was found: ")) return null;
  return { contactName: head[1], contactPhone: head[2], checks, found: rest.slice("What was found: ".length) };
}

// ---------------------------------------------------------------- the state of an incident

export interface TroubleshootTarget {
  description?: string | null;
  reportedOn?: string | Date | null;
  incidentType?: { name?: string | null } | null;
  auditTrail?: readonly { id?: string; action: string; comment: string; timestamp?: string | Date }[] | null;
}

export type RaiserCheck = "complete" | "incomplete" | "skipped" | "none";

/** How the person who raised it did with the self-check of this type. */
export function raiserCheckOf(incident: TroubleshootTarget): RaiserCheck {
  const rule = ruleOf(incident.incidentType?.name);
  if (!rule?.selfCheck) return "none";
  const check = parseDescription(incident.description).checks.find((c) => c.kind === rule.selfCheck);
  if (!check) return "none";
  if (check.direct) return "skipped";
  return check.steps.length >= 2 && (check.result.trim() || endsWithConclusion(check)) ? "complete" : "incomplete";
}

/** Incidents raised before 2026-12-24 whose self-check went to its very end (the person waited the 10 minutes and the network was still down, or the application-level steps ended with "issue persists") have no RESULT line: the log then stopped at its last step, which was the conclusion.
 *  New logs write the RESULT (components/raise/connectivity/NetworkTroubleshooter.tsx); this keeps the old ones from being asked for a second round of phone checks. "Every item opens" is NOT a conclusion. */
function endsWithConclusion(check: { steps: readonly { label: string; detail: string }[] }): boolean {
  const last = check.steps[check.steps.length - 1];
  if (!last) return false;
  return (/^10-Min Wait & Second Restart$/i.test(last.label) && /still offline/i.test(last.detail)) || (/^Final Confirmation$/i.test(last.label) && /issue persists/i.test(last.detail));
}

const time = (t: string | Date | undefined | null): number => (t ? new Date(t).getTime() : 0);

/** The admin's valid record of the CURRENT round of work (after the last re-opening), or null. */
export function adminRecordOf(incident: TroubleshootTarget): { record: AdminRecord; entryId?: string } | null {
  const ordered = [...(incident.auditTrail ?? [])].sort((a, b) => time(a.timestamp) - time(b.timestamp));
  let from = 0;
  ordered.forEach((e, i) => { if (e.action === RESOLUTION_ACTIONS.RE_OPEN) from = i + 1; });
  for (let i = ordered.length - 1; i >= from; i--) {
    const rec = parseAdminRecord(ordered[i]);
    if (rec && adminRecordProblem(rec, incident.incidentType?.name) === null) return { record: rec, entryId: ordered[i].id };
  }
  return null;
}

export interface TroubleshootState {
  /** true when the incident holds concrete troubleshooting (or its type needs none) */
  ok: boolean;
  /** whose it is */
  by: "user" | "admin" | null;
  raiser: RaiserCheck;
  /** what the admin must do when it is not ok, in words for the screen */
  need: string | null;
}

export function troubleshootingState(incident: TroubleshootTarget): TroubleshootState {
  const raiser = raiserCheckOf(incident);
  if (!requiresTroubleshooting(incident.incidentType?.name)) return { ok: true, by: null, raiser, need: null };
  if (raiser === "complete") return { ok: true, by: "user", raiser, need: null };
  if (adminRecordOf(incident)) return { ok: true, by: "admin", raiser, need: null };
  const why: Record<RaiserCheck, string> = {
    complete: "",
    skipped: "The person did not run the self-check and asked for a visit directly.",
    incomplete: "The person's self-check has no conclusion.",
    none: ruleOf(incident.incidentType?.name)?.selfCheck ? "The person raised it without the self-check." : "This type of incident has no self-check for the person.",
  };
  return { ok: false, by: null, raiser, need: `${why[raiser]} Phone the person (or somebody on site), do the checks together and record them first; only then can the job be referred.` };
}

/** Why the job cannot be referred to this place yet, or null. */
export function referralProblem(incident: TroubleshootTarget, to: ReferralKind): string | null {
  if (!referralsOf(incident.incidentType?.name).includes(to)) return "This type of incident cannot be referred there.";
  const s = troubleshootingState(incident);
  return s.ok ? null : s.need;
}

// ---------------------------------------------------------------- what the vendors may see

/** Incidents raised before this moment (the day the rule began, 00:00 Indian time) stay visible to the two vendors as before. */
export const VENDOR_GATE_FROM = new Date("2026-12-13T00:00:00+05:30");

export const isVendorReferralAction = (action: string | null | undefined): boolean => action === AUDIT_ACTIONS.REFERRED_TO_VENDOR;

/** May the Network / Biometric vendor see this incident? Only once the admin has referred it to them (or it is older than the rule). */
export function vendorMayView(incident: { reportedOn?: string | Date | null; auditTrail?: readonly { action: string }[] | null }): boolean {
  if (time(incident.reportedOn) > 0 && time(incident.reportedOn) < VENDOR_GATE_FROM.getTime()) return true;
  return (incident.auditTrail ?? []).some((e) => isVendorReferralAction(e.action));
}
