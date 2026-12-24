// lib/locationPaxRepo.ts
//
// The database side of the PAX directory (rules: lib/raise-pax.ts; table: sql/postgres/08_location_pax.sql). Portable TypeORM.
// INSERT-ONLY by design: the table is locked, the application sign-in has no right to change or delete a row, and this code never tries to. Both calls are best-effort and never throw, like lib/locationMemoryRepo.ts: a missing table must not stop anyone raising an incident.
import { DateTime } from "luxon";
import { getDataSource } from "./db";
import type { LocationPaxRow } from "./db/entities";
import { paxSighting, paxToOffer, type PaxCount } from "./raise-pax";
import { placeKey } from "./raise-location";

let warned = false;
function quietly(what: string, err: unknown) {
  if (warned) return;
  warned = true;
  console.warn(`[LOCATION PAX] ${what} skipped (run sql/postgres/08_location_pax.sql if the table is missing):`, err instanceof Error ? err.message : err);
}

/** The PAX numbers to offer for this department and location: those seen on enough different days, most-seen first. Empty when none, or when the table is not there yet. */
export async function paxAt(departmentCode: number | null | undefined, location: unknown): Promise<string[]> {
  const key = placeKey(location);
  if (departmentCode === null || departmentCode === undefined || !key) return [];
  try {
    const db = await getDataSource();
    const rows = await db.dataSource
      .getRepository<LocationPaxRow>(db.entities.LocationPax)
      .createQueryBuilder("p")
      .select("p.paxNo", "paxNo")
      .addSelect("COUNT(*)", "days")
      .where("p.departmentCode = :departmentCode", { departmentCode })
      .andWhere("p.locationKey = :key", { key })
      .groupBy("p.paxNo")
      .getRawMany<{ paxNo: string; days: string | number }>();
    const counts: PaxCount[] = rows.map((r) => ({ paxNo: String(r.paxNo), days: Number(r.days) }));
    return paxToOffer(counts);
  } catch (err) {
    quietly("reading", err);
    return [];
  }
}

/** Record the sighting of the PAX of an incident just raised (today, Indian time), unless it is not a department PAX or this very sighting is already there. Never changes an existing row. */
export async function lockPax(departmentCode: number | null | undefined, location: unknown, contactNumber: unknown): Promise<void> {
  const today = DateTime.now().setZone("Asia/Kolkata").toISODate() ?? "";
  const row = paxSighting(contactNumber, location, departmentCode, today);
  if (!row || !today) return;
  try {
    const db = await getDataSource();
    const repo = db.dataSource.getRepository<LocationPaxRow>(db.entities.LocationPax);
    const { departmentCode: dc, locationKey, paxNo, seenOn } = row;
    if (await repo.findOne({ where: { departmentCode: dc, locationKey, paxNo, seenOn } })) return;
    await repo.insert(row);
  } catch (err) {
    quietly("saving", err);
  }
}
