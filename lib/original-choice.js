// lib/original-choice.js
//
// Which value to store as "what the person chose" when an admin corrects the type or the priority of an incident (columns original_type and original_priority, sql/01_original_choice.sql).
// If the incident already carries its first choice, nothing changes. If it does not (it was raised before the columns existed), the value it holds NOW is the first choice only when nobody corrected it before; otherwise the first choice
// is no longer known and stays empty rather than being guessed. Pure function, used by lib/incident-repo-prisma.js and guarded by lib/original-choice.test.mjs.
export function firstChoiceToStore({ stored, current, earlierCorrections }) {
  if (stored) return undefined; // already kept: write nothing
  if (earlierCorrections > 0) return undefined; // corrected before: the first choice is unknown
  return current ?? undefined;
}
