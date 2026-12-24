// lib/live-role.ts
//
// THE ROLE IS READ AGAIN ON EVERY REQUEST (owner, 2026-12-12): when the HOD of C&IT withdraws a person's admin or super-admin right in the intranet (retired, deceased, transferred, suspended), IMS must stop honouring it AT ONCE,
// not at the end of the person's 8-hour sign-in. The sign-in still carries the role it was made with; lib/auth.ts asks `liveRole` for the right one each time the session is read (every page and every API request), and the answer
// replaces the carried one. The same works the other way: a person who has just been authorised needs no new sign-in.
//   - Only EMPLOYEES are re-read (admin, sys_admin, telecom_user, etl, standard: the roles the directory decides). The two vendors' shared sign-ins are not in the directory and keep the role of their own table.
//   - The answers are kept for 2 seconds per person (a page makes several requests at once; they share one question to the database), so a withdrawal is honoured within 2 seconds.
//   - When the database cannot answer, the carried role is kept: one failed read must not lock every admin out in the middle of a shift.
// No database here: the lookup comes in, so every rule is tested alone (lib/live-role.test.ts).

/** The roles the intranet's directory decides (everything else, the vendors, is never re-read). */
export const DIRECTORY_ROLES: readonly string[] = ["admin", "sys_admin", "telecom_user", "etl", "standard"];

export const LIVE_ROLE_TTL_MS = 2000;

export function createLiveRole(lookup: (ticketNo: string) => Promise<string | null>, opts: { ttlMs?: number; now?: () => number; onError?: (e: unknown) => void } = {}) {
  const ttl = opts.ttlMs ?? LIVE_ROLE_TTL_MS;
  const now = opts.now ?? Date.now;
  const onError = opts.onError ?? ((e) => console.error("[AUTH] The live role could not be read; the signed-in role is kept:", e instanceof Error ? e.message : e));
  const asked = new Map<string, { at: number; answer: Promise<string | null> }>();

  return async function liveRole(ticketNo: string | undefined | null, carriedRole: string | undefined | null): Promise<string> {
    const carried = String(carriedRole ?? "");
    const ticket = String(ticketNo ?? "").trim();
    if (!ticket || !DIRECTORY_ROLES.includes(carried)) return carried;
    let entry = asked.get(ticket);
    if (!entry || now() - entry.at >= ttl) {
      if (asked.size > 500) asked.clear();
      entry = { at: now(), answer: lookup(ticket) };
      asked.set(ticket, entry);
    }
    try {
      const role = await entry.answer;
      return role && DIRECTORY_ROLES.includes(role) ? role : carried;
    } catch (e) {
      asked.delete(ticket);
      onError(e);
      return carried;
    }
  };
}
