// lib/raise-journey.ts
//
// READS BACK HOW AN INCIDENT WAS RAISED (the owner, 2026-12-11: the whole of the raising must be transparent, in logical order, for the administrator, the super administrator and, where it applies, Telecom, ETL and the two vendors). Pure: no screen, no database.
// Where the record is: when an incident is raised, the Raise page writes the person's own words first and then, below them, what the self-checks found, as plain lines of the description (lib/raise-submit.ts buildPayload):
//     <the person's words>
//
//     SAP Account Type: Single User (SAIL P/No: ...)                       (SAP password incidents only)
//
//     === Guided Connectivity Self-Check (Sequential Log) ===               (Network / Internet / SAP connectivity / iLink / www.dsp.com)
//     1. PC Start (that PC): Windows starts properly and the desktop appears.
//     2. PC Services Checked: Does Not Open: SAP | Opens: www.dsp.com
//     RESULT: ...
//     === Guided Biometric Self-Check (Sequential Log) ===  /  === CCTV Self-Check (Sequential Log) ===  /  === SRM Portal Check (Sequential Log) ===  /  === EPMS Password Check (Sequential Log) ===  /  === SAP GUI Installation Check (Sequential Log) ===      (the same shape)
// This file splits that text back into: the person's words, the SAP account line, and each self-check with its numbered steps, its notes and its RESULT. Nothing is stored twice and nothing in the database changes, so every incident, old or new, reads the same way.
// Only the four headers above are recognised (so a line of the person's own that merely looks like a header is not taken for a log unless it is one of these). An incident without a self-check gives just the words.

import { readOldNotApplicable } from "./connectivity-services";

export type CheckKind = "connectivity" | "biometric" | "cctv" | "srm" | "epms" | "sapgui";

export interface JourneyStep {
  /** The step's number in the log (1, 2, ...). */
  n: number;
  /** What was checked ("PC Services Checked"). */
  label: string;
  /** What was found, as written. */
  detail: string;
  /** The detail cut at " | " (the PC-items step lists "Does Not Open: ... | Opens: ..."); one piece when there is no bar. */
  parts: string[];
}

export interface JourneyCheck {
  kind: CheckKind;
  /** "Network & application check" and the like, for the screen. */
  title: string;
  /** The person did not run the self-check but chose "Request Visit Directly" / the equivalent. */
  direct: boolean;
  steps: JourneyStep[];
  /** Lines that are not numbered steps (the person's selection, a note they typed). */
  notes: string[];
  /** The log's conclusion ("RESULT: ..." without the word), "" when the log has none. */
  result: string;
}

export interface ParsedDescription {
  /** The person's own words, without anything the app added. */
  text: string;
  /** "Single User (SAIL P/No: ...)" for an SAP password incident, else "". */
  sapAccount: string;
  /** What follows "Contact PAX:" (the two answers under a typed PAX, lib/raise-pax-answers.ts), else "". Read it with parseContactPax. */
  contactPax: string;
  checks: JourneyCheck[];
}

const HEADERS: { match: RegExp; kind: CheckKind; title: string }[] = [
  { match: /^===\s*Guided Connectivity Self-Check\b.*===\s*$/i, kind: "connectivity", title: "Network & application check" },
  { match: /^===\s*Guided Biometric Self-Check\b.*===\s*$/i, kind: "biometric", title: "Biometric check" },
  { match: /^===\s*CCTV Self-Check\b.*===\s*$/i, kind: "cctv", title: "CCTV camera check" },
  { match: /^===\s*SRM Portal Check\b.*===\s*$/i, kind: "srm", title: "SRM Portal check" },
  { match: /^===\s*EPMS Password Check\b.*===\s*$/i, kind: "epms", title: "EPMS password check" },
  { match: /^===\s*SAP GUI Installation Check\b.*===\s*$/i, kind: "sapgui", title: "SAP GUI installation check" },
];
const headerOf = (line: string) => HEADERS.find((h) => h.match.test(line.trim()));

const SAP_LINE = /^SAP Account Type:\s*(.*)$/;
const CONTACT_PAX_LINE = /^Contact PAX:\s*(.*)$/;
const STEP_LINE = /^(\d+)\.\s+(.*)$/;
const RESULT_LINE = /^RESULT:\s*(.*)$/;

function parseStep(n: number, body: string): JourneyStep {
  const cut = body.indexOf(": ");
  const label = cut > 0 && cut <= 70 ? body.slice(0, cut) : "";
  const detail = cut > 0 && cut <= 70 ? body.slice(cut + 2) : body;
  return { n, label, detail, parts: detail.split(" | ").map((p) => p.trim()).filter(Boolean).flatMap(readOldNotApplicable) };
}

/** Splits an incident's description into the person's words, the SAP line and the self-checks. Never throws; text it does not understand stays in `text` or in a check's notes. */
export function parseDescription(description: string | null | undefined): ParsedDescription {
  const lines = String(description ?? "").replace(/\r\n?/g, "\n").split("\n");
  const first = lines.findIndex((l) => headerOf(l));
  const wordsPart = first === -1 ? lines : lines.slice(0, first);

  let sapAccount = "";
  let contactPax = "";
  const words: string[] = [];
  for (const l of wordsPart) {
    const sap = SAP_LINE.exec(l.trim());
    const pax = CONTACT_PAX_LINE.exec(l.trim());
    if (sap) sapAccount = sap[1].trim();
    else if (pax) contactPax = pax[1].trim();
    else words.push(l);
  }

  const checks: JourneyCheck[] = [];
  if (first !== -1) {
    let current: JourneyCheck | null = null;
    for (const raw of lines.slice(first)) {
      const line = raw.trim();
      const h = headerOf(line);
      if (h) {
        current = { kind: h.kind, title: h.title, direct: false, steps: [], notes: [], result: "" };
        checks.push(current);
        continue;
      }
      if (!current || !line) continue;
      const step = STEP_LINE.exec(line);
      const result = RESULT_LINE.exec(line);
      if (step) current.steps.push(parseStep(Number(step[1]), step[2]));
      else if (result) current.result = result[1].trim();
      else current.notes.push(line);
    }
    for (const c of checks) c.direct = c.notes.some((n) => /^Selection:\s*Request (Visit|Support) Directly/i.test(n)); // I count only the line the check itself writes; a word in the admin's own note (e.g. "declined") must not count
  }
  return { text: words.join("\n").trim(), sapAccount, contactPax, checks };
}

export interface ContactPaxAnswers {
  /** "Yes", "No", or "" when that question was not asked. */
  active: "" | "Yes" | "No";
  available: "" | "Yes" | "No";
}

/** The two answers out of the "Contact PAX" line (see lib/raise-pax-answers.ts for how it is written). */
export function parseContactPax(line: string): ContactPaxAnswers {
  const answer = (label: RegExp): "" | "Yes" | "No" => {
    const m = label.exec(line);
    return m ? (/^yes$/i.test(m[1]) ? "Yes" : "No") : "";
  };
  return { active: answer(/PAX Active:\s*(\w+)/i), available: answer(/Available For C&IT Call:\s*(\w+)/i) };
}

export interface SapAccount {
  /** "group" for a shared (group) SAP ID, "single" for the person's own P/No, "other" for text this code does not know. */
  mode: "group" | "single" | "other";
  /** The group's SAP sign-in ID in small letters ("" unless mode is "group"). */
  loginId: string;
  /** The SAIL P/No of a single-user request ("" unless mode is "single"). */
  pNo: string;
  /** "Locked in Red" and the like, "" when the line has none. */
  screenStatus: string;
  /** What the person asked the administrator to do, "" when the line has none. */
  action: string;
  /** The line as stored. */
  raw: string;
}

/**
 * Reads the stored "SAP Account Type" line (my rule, 2026-12-23): "Group User (SAP Sign-in ID: ccmsi | SAP Screen Status: Locked in Red | Requested Action: ...)" or "Single User (SAIL P/No: 123)".
 * Incidents raised before the rename say "Multi User"; both are read as a group. Never throws.
 */
export function parseSapAccount(line: string): SapAccount {
  const raw = line.trim();
  const out: SapAccount = { mode: "other", loginId: "", pNo: "", screenStatus: "", action: "", raw };
  const m = /^(Group|Multi) User\s*\(([\s\S]*)\)\s*$/i.exec(raw) ?? /^(Single) User\s*\(([\s\S]*)\)\s*$/i.exec(raw);
  if (!m) return out;
  const group = m[1].toLowerCase() !== "single";
  out.mode = group ? "group" : "single";
  for (const part of m[2].split(" | ")) {
    const cut = part.indexOf(":");
    if (cut < 0) continue;
    const key = part.slice(0, cut).trim().toLowerCase();
    const value = part.slice(cut + 1).trim();
    if (key === "sap sign-in id" || key === "sap sign-in id") out.loginId = value.toLowerCase(); // a group ID is always shown in small letters; incidents saved before 2026-12-24 say "SAP Sign-in ID", so I read both (my rule)
    else if (key === "sail p/no") out.pNo = value;
    else if (key === "sap screen status") out.screenStatus = value;
    else if (key === "requested action") out.action = value;
  }
  return out;
}

/** The words of a "Does Not Open: ..." / "Opens: ..." piece: which side it is on, for the colour. */
export function partTone(part: string): "bad" | "good" | "plain" {
  if (/^does not open\b/i.test(part)) return "bad";
  if (/^opens\b/i.test(part)) return "good";
  return "plain";
}

/** A short line for the closed card: how many steps were walked and what the conclusion was. */
export function journeySummary(p: ParsedDescription): string {
  if (p.checks.length === 0) return "The person raised it directly, without a self-check.";
  const direct = p.checks.some((c) => c.direct);
  const steps = p.checks.reduce((n, c) => n + c.steps.length, 0);
  const result = p.checks.map((c) => c.result).find(Boolean);
  const head = direct ? "The person asked for a visit without running the self-check" : `${steps} self-check step${steps === 1 ? "" : "s"} done before raising`;
  return result ? `${head}. ${result.length > 140 ? `${result.slice(0, 137)}…` : result}` : `${head}.`;
}
