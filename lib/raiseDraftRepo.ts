// lib/raiseDraftRepo.ts
//
// Portable TypeORM repository for auto-saving & resuming in-progress /raise incidents
// and troubleshooting sessions across PC restarts, cache clears, and browser switches.

import { DateTime } from "luxon";
import { LessThan } from "typeorm";
import { ensureRaiseDraftsTable, getDataSource } from "./db";
import type { RaiseDraftRow } from "./db/entities";
import { newId } from "./db/transformers";
import { DRAFT_TTL_HOURS, isResumableDraftJson } from "./raiseDraftRules";
import { claimRestartPass } from "./restartPassClaim";

export const RAISE_DRAFT_TTL_HOURS = DRAFT_TTL_HOURS;

/** Expired drafts are deleted when their owner comes back; a person who never returns would leave a row forever, so saving also sweeps the expired ones (at most every 10 minutes per server instance; the index on expires_at keeps it cheap). */
const PURGE_EVERY_MS = 10 * 60 * 1000;
let lastPurgeAt = 0;

export interface ActiveRaiseDraftRecord {
  userId: string;
  ticketNo: string;
  payloadJson: string;
  lastAnchor: string | null;
  updatedAt: string;
  expiresAt: string;
  /** True when sign-in should send the person back to /raise (an incident type was chosen); see lib/raiseDraftRules.ts. */
  resumable: boolean;
}

export async function getActiveRaiseDraft(
  userId: string
): Promise<ActiveRaiseDraftRecord | null> {
  if (!userId) return null;
  const db = await getDataSource();
  await ensureRaiseDraftsTable(db);
  const repo = db.dataSource.getRepository<RaiseDraftRow>(db.entities.RaiseDraft);
  const existing = await repo.findOne({ where: { userId } });
  if (!existing) return null;

  const now = DateTime.utc().toJSDate();
  if (existing.expiresAt <= now) {
    await repo.delete({ userId }).catch(() => {});
    return null;
  }

  return {
    userId: existing.userId,
    ticketNo: existing.ticketNo,
    payloadJson: existing.payloadJson,
    lastAnchor: existing.lastAnchor,
    updatedAt: existing.updatedAt.toISOString(),
    expiresAt: existing.expiresAt.toISOString(),
    resumable: isResumableDraftJson(existing.payloadJson),
  };
}

export async function upsertRaiseDraft(input: {
  userId: string;
  ticketNo: string;
  payloadJson: string;
  lastAnchor: string | null;
  restartJti?: string | null;
  restartExpiresAt?: Date | null;
}): Promise<ActiveRaiseDraftRecord> {
  const db = await getDataSource();
  await ensureRaiseDraftsTable(db);
  const repo = db.dataSource.getRepository<RaiseDraftRow>(db.entities.RaiseDraft);

  const nowDt = DateTime.utc();
  const now = nowDt.toJSDate();
  const expiresAt = nowDt.plus({ hours: RAISE_DRAFT_TTL_HOURS }).toJSDate();
  const normalizedAnchor = input.lastAnchor?.slice(0, 120) || null;

  const existing = await repo.findOne({ where: { userId: input.userId } });
  if (existing) {
    await repo.update(
      { id: existing.id },
      {
        ticketNo: input.ticketNo,
        payloadJson: input.payloadJson,
        lastAnchor: normalizedAnchor,
        ...(input.restartJti !== undefined ? { restartJti: input.restartJti } : {}),
        ...(input.restartExpiresAt !== undefined
          ? { restartExpiresAt: input.restartExpiresAt }
          : {}),
        expiresAt,
        updatedAt: now,
      }
    );
  } else {
    await repo.insert({
      id: newId(),
      userId: input.userId,
      ticketNo: input.ticketNo,
      payloadJson: input.payloadJson,
      lastAnchor: normalizedAnchor,
      restartJti: input.restartJti ?? null,
      restartExpiresAt: input.restartExpiresAt ?? null,
      expiresAt,
      updatedAt: now,
      createdAt: now,
    });
  }

  if (now.getTime() - lastPurgeAt > PURGE_EVERY_MS) {
    lastPurgeAt = now.getTime();
    repo.delete({ expiresAt: LessThan(now) }).catch(() => {});
  }

  return {
    userId: input.userId,
    ticketNo: input.ticketNo,
    payloadJson: input.payloadJson,
    lastAnchor: normalizedAnchor,
    updatedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    resumable: isResumableDraftJson(input.payloadJson),
  };
}

export async function consumeRaiseDraftRestartPass(
  userId: string,
  expectedJti: string
): Promise<boolean> {
  if (!userId || !expectedJti) return false;
  const db = await getDataSource();
  await ensureRaiseDraftsTable(db);
  const repo = db.dataSource.getRepository<RaiseDraftRow>(db.entities.RaiseDraft);
  // updated_at is NOT touched: it is the draft's version, which open tabs compare to notice a change made elsewhere.
  return claimRestartPass(
    {
      findByUser: (id) => repo.findOne({ where: { userId: id } }),
      burnIfJti: async (rowId, jti) =>
        (
          await repo.update(
            { id: rowId, restartJti: jti },
            { restartJti: null, restartExpiresAt: null }
          )
        ).affected ?? 0,
    },
    userId,
    expectedJti,
    DateTime.utc().toJSDate()
  );
}

/** Cancels an armed restart pass (sign-out, "changed my mind") without touching the draft itself. */
export async function revokeRaiseDraftRestartPass(userId: string): Promise<void> {
  if (!userId) return;
  const db = await getDataSource();
  await ensureRaiseDraftsTable(db);
  const repo = db.dataSource.getRepository<RaiseDraftRow>(db.entities.RaiseDraft);
  await repo.update({ userId }, { restartJti: null, restartExpiresAt: null });
}

export async function deleteRaiseDraft(userId: string): Promise<void> {
  if (!userId) return;
  const db = await getDataSource();
  await ensureRaiseDraftsTable(db);
  const repo = db.dataSource.getRepository<RaiseDraftRow>(db.entities.RaiseDraft);
  await repo.delete({ userId });
}
