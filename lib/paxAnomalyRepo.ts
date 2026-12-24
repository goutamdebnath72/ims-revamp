// lib/paxAnomalyRepo.ts
//
// Reads what the Raise form has seen (ims.location_pax, all days) and the master directory, and gives the differences (rules: lib/pax-anomalies.ts). Portable TypeORM for the sightings; the directory comes through its port (lib/paxDirectoryRepo.ts).
import { getDataSource } from "./db";
import type { LocationPaxRow, PaxCardDismissedRow } from "./db/entities";
import { loadDirectory } from "./paxDirectoryRepo";
import { findPaxAnomalies, type PaxAnomaly, type PaxSightingTotal } from "./pax-anomalies";
import { dismissKey, withoutDismissed } from "./pax-dismiss";
import { placeKey } from "./raise-location";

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

let warnedDismissed = false;

/** The cards an admin has deleted (dismissKey of each). Best-effort: when the table is not there yet (sql/postgres/24_pax_card_dismissed.sql), nothing is hidden and the page works as before. */
async function dismissedKeys(): Promise<Set<string>> {
  try {
    const db = await getDataSource();
    const rows = await db.dataSource.getRepository<PaxCardDismissedRow>(db.entities.PaxCardDismissed).find();
    return new Set(rows.map((r) => `${r.departmentCode}|${r.placeKey}|${r.paxNo}`));
  } catch (err) {
    if (!warnedDismissed) {
      warnedDismissed = true;
      console.warn("[PAX CHECK] the deleted cards cannot be read (run sql/postgres/24_pax_card_dismissed.sql):", err instanceof Error ? err.message : err);
    }
    return new Set();
  }
}

/** Every difference, the deleted cards included. The directory and the sightings are two independent reads, so they are made together: the page waits for the slower one, not for both one after the other. */
async function allAnomalies(): Promise<PaxCheck> {
  const sightings = sightingTotals();
  sightings.catch(() => undefined); // a failed read is reported below; this only keeps an early failure from being "unhandled" while the directory is awaited
  let directory;
  try {
    directory = await loadDirectory(Date.now(), true);
  } catch (err) {
    console.warn("[PAX CHECK] the directory cannot be read (run sql/postgres/09_pax_directory_read.sql):", err instanceof Error ? err.message : err);
    return { available: false };
  }
  return { available: true, anomalies: findPaxAnomalies(await sightings, directory.rows, directory.names) };
}

/** The differences for the admin's page, without the cards an admin has deleted. `available: false` when the directory cannot be read (without it every sighting would look new, which would be a false report). */
export async function checkPax(): Promise<PaxCheck> {
  const [all, dismissed] = await Promise.all([allAnomalies(), dismissedKeys()]);
  const check: PaxCheck = all.available ? { available: true, anomalies: withoutDismissed(all.anomalies, dismissed) } : all;
  counted = { at: Date.now(), check }; // the sidebar count follows the page the admin has just seen
  return check;
}

export type DismissResult = "done" | "gone" | "unavailable" | "failed";

/** Deletes one card for everybody: only a card that is on the page now can be deleted ("gone" otherwise, which also covers a card somebody else has just deleted), and the card is only HIDDEN (lib/pax-dismiss.ts): no sighting and no directory line is touched.
 *  "unavailable": the table of deleted cards is not there yet (or the directory cannot be read); "failed": anything else went wrong (the reason is in the server log, so a different fault is never blamed on the missing table). The sidebar's count is forgotten, so it follows at once. */
export async function dismissPaxCard(card: { departmentCode: number; location: string; paxNo: string }, by: { ticketNo: string; name: string | null }): Promise<DismissResult> {
  const all = await allAnomalies();
  if (!all.available) return "unavailable";
  const key = dismissKey(card.departmentCode, card.location, card.paxNo);
  const found = all.anomalies.find((a) => dismissKey(a.departmentCode, a.location, a.paxNo) === key);
  if (!found) return "gone";
  try {
    const db = await getDataSource();
    const repo = db.dataSource.getRepository<PaxCardDismissedRow>(db.entities.PaxCardDismissed);
    const row = { departmentCode: found.departmentCode, placeKey: placeKey(found.location), paxNo: found.paxNo };
    if (!(await repo.findOne({ where: row }))) {
      await repo.insert({ ...row, place: found.location.slice(0, 255), cardKind: found.kind, dismissedAt: new Date(), dismissedByTicket: by.ticketNo.slice(0, 20), dismissedByName: by.name ? by.name.slice(0, 100) : null });
    }
  } catch (err) {
    const tableMissing = (err as { code?: string; driverError?: { code?: string } } | null)?.driverError?.code === "42P01" || (err as { code?: string } | null)?.code === "42P01"; // Postgres: undefined_table
    console.warn(`[PAX CHECK] a card could not be deleted${tableMissing ? " (run sql/postgres/24_pax_card_dismissed.sql)" : ""}:`, err instanceof Error ? err.message : err);
    return tableMissing ? "unavailable" : "failed";
  }
  counted = null;
  return "done";
}
