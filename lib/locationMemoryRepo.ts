// lib/locationMemoryRepo.ts
//
// The database side of the Raise form's Location memory (rules: lib/raise-location.ts; table: sql/postgres/07_location_memory.sql). Portable TypeORM, like lib/raiseDraftRepo.ts.
// Both calls are best-effort by design: the suggestion is a convenience, so a missing table or a hiccup must never stop anyone raising an incident. They never throw.
import { getDataSource } from "./db";
import type { LocationMemoryRow } from "./db/entities";
import { isExecutiveTicket } from "./raise-rules";
import { placesFor, planRemember, type PlaceRow } from "./raise-location";

let warned = false;
function quietly(what: string, err: unknown) {
  if (warned) return;
  warned = true;
  console.warn(`[LOCATION MEMORY] ${what} skipped (run sql/postgres/07_location_memory.sql if the table is missing):`, err instanceof Error ? err.message : err);
}

const toPlace = (r: LocationMemoryRow): PlaceRow => ({ placeKey: r.placeKey, place: r.place, departmentCode: r.departmentCode, usedAt: r.usedAt });

/** The places to offer this person now (only those of their current department, newest first). Empty when there is nothing, or when the table is not there yet. */
export async function recentPlaces(ticketNo: string, departmentCode: number | null | undefined): Promise<string[]> {
  if (!ticketNo) return [];
  try {
    const db = await getDataSource();
    const rows = await db.dataSource.getRepository<LocationMemoryRow>(db.entities.LocationMemory).find({ where: { ticketNo } });
    return placesFor(rows.map(toPlace), departmentCode);
  } catch (err) {
    quietly("reading", err);
    return [];
  }
}

/** Remember the place of an incident just raised: writes it, erases the places of an old department, and keeps one place for a non-executive (the new one replaces the old) or the newest few for an executive. */
export async function rememberPlace(ticketNo: string, departmentCode: number | null | undefined, location: unknown): Promise<void> {
  if (!ticketNo) return;
  try {
    const db = await getDataSource();
    await db.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository<LocationMemoryRow>(db.entities.LocationMemory);
      const plan = planRemember((await repo.find({ where: { ticketNo } })).map(toPlace), location, departmentCode, new Date(), isExecutiveTicket(ticketNo));
      if (!plan) return;
      for (const placeKey of plan.erase) await repo.delete({ ticketNo, placeKey });
      await repo.save({ ticketNo, ...plan.write });
    });
  } catch (err) {
    quietly("saving", err);
  }
}
