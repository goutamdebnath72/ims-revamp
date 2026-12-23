// lib/paxAnomalyRepo.ts
//
// Reads what the Raise form has seen (ims.location_pax, all days) and the master directory, and gives the differences (rules: lib/pax-anomalies.ts). Portable TypeORM for the sightings; the directory comes through its port (lib/paxDirectoryRepo.ts).
import { getDataSource } from "./db";
import type { LocationPaxRow } from "./db/entities";
import { loadDirectory } from "./paxDirectoryRepo";
import { findPaxAnomalies, type PaxAnomaly, type PaxSightingTotal } from "./pax-anomalies";

export type PaxCheck = { available: true; anomalies: PaxAnomaly[] } | { available: false };

async function sightingTotals(): Promise<PaxSightingTotal[]> {
  const db = await getDataSource();
  const rows = await db.dataSource
    .getRepository<LocationPaxRow>(db.entities.LocationPax)
    .createQueryBuilder("p")
    .select("p.departmentCode", "departmentCode")
    .addSelect("p.locationKey", "locationKey")
    .addSelect("MAX(p.location)", "location")
    .addSelect("p.paxNo", "paxNo")
    .addSelect("COUNT(*)", "days")
    .addSelect("MAX(p.seenOn)", "lastSeen")
    .groupBy("p.departmentCode")
    .addGroupBy("p.locationKey")
    .addGroupBy("p.paxNo")
    .getRawMany<{ departmentCode: number | string; location: string; paxNo: string; days: number | string; lastSeen: string }>();
  return rows.map((r) => ({ departmentCode: Number(r.departmentCode), location: String(r.location), paxNo: String(r.paxNo), days: Number(r.days), lastSeen: String(r.lastSeen) }));
}

const COUNT_TTL_MS = 60_000;
let counted: { at: number; check: PaxCheck } | null = null;

/** The same check, kept for a minute: the sidebar asks for the number of waiting cards on every admin's screen, and the answer is the same for all of them. */
export async function checkPaxCached(now: number = Date.now()): Promise<PaxCheck> {
  if (counted && now - counted.at < COUNT_TTL_MS) return counted.check;
  const check = await checkPax();
  counted = { at: now, check };
  return check;
}

/** The differences for the admin's page. `available: false` when the directory cannot be read (without it every sighting would look new, which would be a false report).
 *  The directory and the sightings are two independent reads, so they are made together: the page waits for the slower one, not for both one after the other. */
export async function checkPax(): Promise<PaxCheck> {
  const sightings = sightingTotals();
  sightings.catch(() => undefined); // a failed read is reported below; this only keeps an early failure from being "unhandled" while the directory is awaited
  let directory;
  try {
    directory = await loadDirectory(Date.now(), true);
  } catch (err) {
    console.warn("[PAX CHECK] the directory cannot be read (run sql/postgres/09_pax_directory_read.sql):", err instanceof Error ? err.message : err);
    return { available: false };
  }
  const check: PaxCheck = { available: true, anomalies: findPaxAnomalies(await sightings, directory.rows, directory.names) };
  counted = { at: Date.now(), check }; // the sidebar count follows the page the admin has just seen
  return check;
}
