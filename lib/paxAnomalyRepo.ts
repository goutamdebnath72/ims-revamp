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

/** The differences for the admin's page. `available: false` when the directory cannot be read (without it every sighting would look new, which would be a false report). */
export async function checkPax(): Promise<PaxCheck> {
  let directory;
  try {
    directory = await loadDirectory(0);
  } catch (err) {
    console.warn("[PAX CHECK] the directory cannot be read (run sql/postgres/09_pax_directory_read.sql):", err instanceof Error ? err.message : err);
    return { available: false };
  }
  return { available: true, anomalies: findPaxAnomalies(await sightingTotals(), directory.rows, directory.names) };
}
