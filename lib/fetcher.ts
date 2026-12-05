// lib/fetcher.ts
//
// The SWR fetcher of IMS: a non-OK answer (401 after the session ended, 404 for an incident the person may not see, 500) becomes an ERROR, never `data`.
// Before 2026-12-05 every screen used `fetch(url).then(r => r.json())`, so `{ message: "..." }` arrived as if it were the incident (or the list of types) and the screens showed "undefined" or crashed on `.map`.
// The error carries the HTTP status, so a screen can tell "not found" from "server error".

export class FetchError extends Error {
  status: number;
  constructor(status: number) {
    super(`Request failed (${status})`);
    this.name = "FetchError";
    this.status = status;
  }
}

export async function jsonFetcher<T = unknown>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new FetchError(res.status);
  return (await res.json()) as T;
}
