// lib/gate/limiter.ts
//
// A small speed limit for the password door (app/api/gate/route.ts): per caller address, at most `max` tries in `windowMs`. It lives in the memory of one server copy, which is enough to slow a script that hammers the door.
// Exports: createLimiter({ max, windowMs }) gives { take(key) -> { ok } }; clientIp(headers) gives the caller's address.

export interface Limiter {
  take(key: string, now?: number): { ok: boolean };
}

export function createLimiter({ max, windowMs }: { max: number; windowMs: number }): Limiter {
  const hits = new Map<string, number[]>();
  return {
    take(key: string, now: number = Date.now()) {
      const fresh = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (fresh.length >= max) {
        hits.set(key, fresh);
        return { ok: false };
      }
      fresh.push(now);
      hits.set(key, fresh);
      if (hits.size > 5000) {
        for (const [k, v] of hits) {
          if (!v.some((t) => now - t < windowMs)) hits.delete(k);
        }
      }
      return { ok: true };
    },
  };
}

export function clientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0].trim() : headers.get("x-real-ip")) || "unknown";
}
