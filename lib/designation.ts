// lib/designation.ts
//
// HOW A PERSON'S DESIGNATION IS WRITTEN NEXT TO THE NAME, pure (no screen, no database). The owner's rule (2026-12-13): officers want to see their designation wherever their name is used, and it must be the CURRENT one, so it is never written in the code: it is read from the shared people table (public."user".designation) every time (lib/live-designation.ts) and this file only decides how it is shown.
//   - An executive's designation is shown, short where the plant says it short: "General Manager" -> "GM", "Asst. General Manager" -> "AGM". Anything else is shown as the table has it ("Sr. Manager", "Medical Officer").
//   - A non-executive has a pay GRADE in that column ("S-11", "S-4"...), which is not a designation: nothing is shown. An empty value or "N/A" shows nothing either.
//   - A name without a designation is written as it is (never "NAME, null").
// Tested by lib/designation.test.ts. Read by every screen that writes a person's name (components/incident/PersonName.tsx).

const SHORT: Readonly<Record<string, string>> = {
  "general manager": "GM",
  "asst. general manager": "AGM",
  "dy. general manager": "DGM",
  "chief general manager": "CGM",
  "executive director": "ED",
  "asst. manager": "AM",
  "dy. manager": "DM",
  "sr. manager": "Sr. Manager",
};

/** The pay grade of a non-executive: "S-11", "S-4"... */
const GRADE = /^s\s*-?\s*\d{1,2}$/i;

/** What to show next to the name, or null when nothing is to be shown. */
export function officerDesignation(raw: string | null | undefined): string | null {
  const text = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!text || /^n\/?a$/i.test(text) || GRADE.test(text)) return null;
  return SHORT[text.toLowerCase()] ?? text;
}

/** "RAKESH OJHA, GM", or just the name when there is no designation to show. */
export function nameWithDesignation(name: string | null | undefined, raw: string | null | undefined): string {
  const n = String(name ?? "").trim();
  const d = officerDesignation(raw);
  return n && d ? `${n}, ${d}` : n;
}
