// lib/incidentImageRepo.ts
//
// The database side of the optional pictures of an incident (rules: lib/incident-images.ts; table: sql/postgres/12_incident_images.sql). Portable TypeORM, like lib/locationMemoryRepo.ts: the picture is kept as base64 text.
// Reading the list never fails an incident page: when the table is not there yet (the SQL not run) the list is simply empty and one line is written to the log. Adding a picture does throw, so the route can tell the person plainly.
import { getDataSource } from "./db";
import { newId } from "./db/transformers";
import type { IncidentImageRow } from "./db/entities";

/** What a screen needs to show a picture's place in a list: everything but the bytes. */
export interface IncidentImageMeta {
  id: string;
  fileName: string;
  width: number;
  height: number;
  byteSize: number;
  createdAt: string;
}

let warned = false;
function quietly(err: unknown) {
  if (warned) return;
  warned = true;
  console.warn("[INCIDENT IMAGES] reading skipped (run sql/postgres/12_incident_images.sql if the table is missing):", err instanceof Error ? err.message : err);
}

async function images() {
  const db = await getDataSource();
  return db.dataSource.getRepository<IncidentImageRow>(db.entities.IncidentImage);
}

/** The pictures of an incident, oldest first, without their bytes. Empty when there are none or the table is not there yet. */
export async function listImages(incidentId: string): Promise<IncidentImageMeta[]> {
  try {
    const rows = await (await images()).find({
      where: { incidentId },
      select: { id: true, fileName: true, width: true, height: true, byteSize: true, createdAt: true },
      order: { createdAt: "ASC" },
    });
    return rows.map((r) => ({ id: r.id, fileName: r.fileName, width: r.width, height: r.height, byteSize: r.byteSize, createdAt: new Date(r.createdAt).toISOString() }));
  } catch (err) {
    quietly(err);
    return [];
  }
}

/** One picture of this incident with its bytes, or null (the id of another incident's picture is not found here). */
export async function getImage(incidentId: string, imageId: string): Promise<{ mimeType: string; bytes: Buffer; fileName: string } | null> {
  try {
    const row = await (await images()).findOne({ where: { id: imageId, incidentId } });
    return row ? { mimeType: row.mimeType, bytes: Buffer.from(row.dataB64, "base64"), fileName: row.fileName } : null;
  } catch (err) {
    quietly(err);
    return null;
  }
}

/** How many pictures the incident already carries. Throws when the table is not there. */
export async function countImages(incidentId: string): Promise<number> {
  return (await images()).count({ where: { incidentId } });
}

/** Keeps one JPEG for the incident and answers its id. Throws when the table is not there. */
export async function addImage(incidentId: string, picture: { fileName: string; width: number; height: number; bytes: Uint8Array }): Promise<string> {
  const id = newId();
  await (await images()).save({
    id,
    incidentId,
    fileName: picture.fileName,
    mimeType: "image/jpeg",
    width: picture.width,
    height: picture.height,
    byteSize: picture.bytes.byteLength,
    dataB64: Buffer.from(picture.bytes).toString("base64"),
    createdAt: new Date(),
  });
  return id;
}
