// lib/restartPassClaim.ts
//
// The rule that makes the PC Restart Pass SINGLE-USE, kept apart from the database so it can be tested.
// The store's burn step must be ONE conditional update ("... WHERE restart_jti = <this pass>") reporting how many rows it changed:
// two requests carrying the same cookie at the same moment (two tabs, React's double effect in development) then have exactly one winner,
// and a cookie whose pass is not the one on record (an older pass, a forged id) changes nothing, so it cannot burn the person's current pass.

export interface RestartPassRow {
  id: string;
  restartJti: string | null;
  restartExpiresAt: Date | null;
  expiresAt: Date;
}

export interface RestartPassStore {
  findByUser(userId: string): Promise<RestartPassRow | null>;
  /** Clears the pass only while the row still holds `jti`; resolves to the number of rows it changed (0 or 1). */
  burnIfJti(rowId: string, jti: string): Promise<number>;
}

export async function claimRestartPass(
  store: RestartPassStore,
  userId: string,
  jti: string,
  now: Date
): Promise<boolean> {
  if (!userId || !jti) return false;
  const row = await store.findByUser(userId);
  if (!row || row.restartJti !== jti) return false;
  if ((await store.burnIfJti(row.id, jti)) < 1) return false; // somebody else claimed it first
  return Boolean(row.restartExpiresAt) && (row.restartExpiresAt as Date) > now && row.expiresAt > now;
}
