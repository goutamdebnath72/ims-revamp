-- sql/postgres/15_remove_staff_stars.sql
--
-- Only the person who raised an incident rates it (the owner, 2026-12-12). Until now the admin (and Telecom / ETL) gave "satisfaction" stars when pressing Resolve, and they were saved as the incident's rating even when the person never answered.
-- The app no longer asks for them. This clears the stars those steps left behind:
--   * an incident that is still "Resolved" has no answer from the person yet, so any rating on it is the staff member's;
--   * a "Resolved" entry of the audit trail is the staff member's step (the person's own stars are on the entry that closes it).
-- The person's own ratings (on closed incidents and on their "Closed" entries) are not touched.
-- Run once, by hand, as the schema owner (postgres). Safe to run twice. Read the counts first if you wish:
--   SELECT count(*) FROM ims.incidents WHERE status = 'Resolved' AND rating IS NOT NULL;
--   SELECT count(*) FROM ims.audit_entries WHERE action = 'Resolved' AND rating IS NOT NULL;

BEGIN;

UPDATE ims.incidents SET rating = NULL WHERE status = 'Resolved' AND rating IS NOT NULL;
UPDATE ims.audit_entries SET rating = NULL WHERE action = 'Resolved' AND rating IS NOT NULL;

COMMIT;
