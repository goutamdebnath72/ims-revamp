// lib/live-designation.ts
//
// THE CURRENT DESIGNATION OF PEOPLE, read from the shared people table on every ask (the owner, 2026-12-13: "never static code, always from the database"). Server side only; how it is written next to a name is dsp-shared/designation (src/designation.ts).
// A failed read never breaks a page: the answer is just empty and the names are shown without a designation.

import { getEmployeeDirectory } from "@/lib/db";
import type { DirectoryPerson, EmployeeDirectoryPort } from "@/lib/db/employeeDirectoryPort";

/** The people with these ticket numbers as they are today (ticket -> person). One read, whatever the number of tickets. */
export async function livePeopleByTicket(tickets: readonly (string | null | undefined)[], directory: EmployeeDirectoryPort = getEmployeeDirectory()): Promise<Map<string, DirectoryPerson>> {
  const out = new Map<string, DirectoryPerson>();
  const wanted = [...new Set(tickets.map((t) => String(t ?? "").trim()).filter(Boolean))];
  if (wanted.length === 0 || !directory.listPeopleByTicket) return out;
  try {
    for (const p of await directory.listPeopleByTicket(wanted)) out.set(String(p.ticketNo), p);
  } catch (err) {
    console.error("[DESIGNATION] live read failed:", err instanceof Error ? err.message : err);
  }
  return out;
}
