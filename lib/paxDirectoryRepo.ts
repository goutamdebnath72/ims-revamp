// lib/paxDirectoryRepo.ts
//
// THE MASTER PAX DIRECTORY, READ FOR THE RAISE FORM. Which numbers belong to a department at a typed place is decided by dsp-shared/paxMatch (one rule for every app); this file only fetches the directory and the department's name.
// The directory is a few dozen to a few thousand lines and changes only when the HOD or a delegate edits it, so it is read whole and kept for PAX_DIRECTORY_TTL_MS (an edit shows within a minute). Best-effort and never throws: without the read door
// (sql/postgres/09_pax_directory_read.sql) or the table, the answer is simply "nothing", and the form falls back on the numbers it has seen itself (lib/locationPaxRepo.ts).
import { paxForPlace, type PaxDirectoryRow } from "dsp-shared/paxMatch";
import { getPaxDirectory } from "./db";
import { getIntranetDepartments } from "./intranetDepartments";
import { etlPaxNumbers, mrsPaxNumbers } from "./mrs-pax";

export const PAX_DIRECTORY_TTL_MS = 60_000;
/** The department names change a few times a year, so they are kept far longer than the directory lines (which an admin may have just changed). */
export const DEPARTMENT_NAMES_TTL_MS = 10 * 60_000;

let kept: { at: number; rows: PaxDirectoryRow[]; names: Map<number, string> } | null = null;
let keptNames: { at: number; names: Map<number, string> } | null = null;
let warned = false;

/** department code -> name, from the memory when it is not older than DEPARTMENT_NAMES_TTL_MS. */
async function departmentNames(now: number): Promise<Map<number, string>> {
  if (keptNames && now - keptNames.at < DEPARTMENT_NAMES_TTL_MS) return keptNames.names;
  const names = new Map((await getIntranetDepartments()).map((d) => [d.code, d.name] as const));
  keptNames = { at: now, names };
  return names;
}

/** The whole directory and the department names, from the memory when it is fresh. `fresh` reads the directory lines again whatever their age (the PAX check page: an admin may have just saved a line); the names still come from their own, longer memory,
 *  and both are read at the same time. Throws when the directory cannot be read (the callers decide what that means). */
export async function loadDirectory(now: number = Date.now(), fresh = false) {
  // my rule, 2026-12-22: "fresh" must be its own flag; passing now = 0 made the age negative, so the old copy was kept for ever
  if (!fresh && kept && now - kept.at < PAX_DIRECTORY_TTL_MS) return kept;
  const [rows, names] = await Promise.all([getPaxDirectory().listPax(), departmentNames(now)]);
  kept = { at: now, rows, names };
  return kept;
}

/** The directory's numbers for this department at this place, in the order of paxForPlace. Empty when there is nothing, or the directory cannot be read. */
export async function directoryPaxFor(departmentCode: number | null | undefined, place: unknown): Promise<string[]> {
  const text = String(place ?? "").trim();
  if (departmentCode === null || departmentCode === undefined || !text) return [];
  try {
    const { rows, names } = await loadDirectory();
    return paxForPlace(rows, names.get(departmentCode) ?? "", text);
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn("[PAX DIRECTORY] reading skipped (run sql/postgres/09_pax_directory_read.sql if the door is missing):", err instanceof Error ? err.message : err);
    }
    return [];
  }
}

/** The PAX numbers of the MRS department (lib/mrs-pax.ts), for the CCTV self-check's "no power at the DVR" advice. Empty when the directory has none or cannot be read: the advice then names the MRS department without a number. */
export async function mrsPax(): Promise<string[]> {
  return departmentNumbers(mrsPaxNumbers);
}

/** The PAX numbers of the ETL department, for the PC-start check ("the desktop is not appearing": lib/pc-start.ts). Empty when the directory has none or cannot be read. */
export async function etlPax(): Promise<string[]> {
  return departmentNumbers(etlPaxNumbers);
}

async function departmentNumbers(pick: (rows: PaxDirectoryRow[]) => string[]): Promise<string[]> {
  try {
    const { rows } = await loadDirectory();
    return pick(rows);
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn("[PAX DIRECTORY] reading skipped (run sql/postgres/09_pax_directory_read.sql if the door is missing):", err instanceof Error ? err.message : err);
    }
    return [];
  }
}
