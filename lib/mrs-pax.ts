// lib/mrs-pax.ts
//
// THE PAX NUMBERS OF THE MRS DEPARTMENT (MRS Control, which attends the electrical complaints and so the power at a place), read from the one PAX directory (public.pax_directory, kept by the HOD of C&IT and the people the HOD delegates).
// The CCTV self-check shows them when the place of the DVR has load shedding / a power cut (lib/cctv-triage.ts): the person is told to ring MRS to have the power put right. Pure: no database, so it is tested offline; the read is lib/paxDirectoryRepo.ts (mrsPax).
// The ETL department's numbers (the PC-start check, lib/pc-start.ts) are read the same way, with the word "etl".
// A row belongs to MRS when the word "mrs" is one of the words of its DEPARTMENT name ("MRS Control", "M.R.S", "MRS (Electrical)"); a department that only contains those letters inside another word does not count. The same number is given once.

import { normalizePax, type PaxDirectoryRow } from "dsp-shared/paxMatch";

export const MRS_WORD = "mrs";

/** Is this department name MRS's? "M R S" / "M.R.S" count too (the directory is free text). */
export function isMrsDepartment(deptName: string): boolean {
  const n = normalizePax(deptName);
  return n.split(" ").includes(MRS_WORD) || /(^| )m r s( |$)/.test(n);
}

export const ETL_WORD = "etl";

/** Is this department name ETL's? "E.T.L" / "E T L" count too. */
export function isEtlDepartment(deptName: string): boolean {
  const n = normalizePax(deptName);
  return n.split(" ").includes(ETL_WORD) || /(^| )e t l( |$)/.test(n);
}

/** The numbers of the directory rows whose department passes `belongs`, each once, in the directory's order. */
function numbersOf(rows: readonly PaxDirectoryRow[], belongs: (deptName: string) => boolean): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    const number = String(r.number ?? "").trim();
    if (!number || seen.has(number) || !belongs(r.deptName)) continue;
    seen.add(number);
    out.push(number);
  }
  return out;
}

/** The MRS numbers of the directory, each once, in the directory's order. Empty when it has none. */
export function mrsPaxNumbers(rows: readonly PaxDirectoryRow[]): string[] {
  return numbersOf(rows, isMrsDepartment);
}

/** The ETL numbers of the directory, each once, in the directory's order. Empty when it has none. */
export function etlPaxNumbers(rows: readonly PaxDirectoryRow[]): string[] {
  return numbersOf(rows, isEtlDepartment);
}
