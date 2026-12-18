-- 19_delete_three_test_incidents.sql
--
-- Removes three test incidents so they can be raised again fresh (owner's request, 2026-12-17):
--   20261217201251-8633   ESS PASSWORD
--   20261217100248-E7E7   SAP PASSWORD/AUTHENTICATION
--   20261214103736-3AAA   SAP PASSWORD/AUTHENTICATION
--
-- WHAT IT DOES, in ONE transaction (all or nothing):
--   1. stops, changing nothing, unless it finds exactly these 3 incidents;
--   2. makes a copy of them in the schema ims_archive (tables with today's date in the name), so nothing is lost for good;
--   3. deletes their audit entries (comments, status changes), then the incidents (their pictures go with them by the table's own rule);
--   4. shows what is left.
-- Untouched: every other incident, people, types, the C&IT roster and everything of the other two apps.
-- Run it ONCE, in the Supabase SQL editor. Running it a second time stops at the first check (the incidents are gone) and changes nothing.
-- To drop the copies later, when you are sure:  DROP TABLE ims_archive.incidents_20261217, ims_archive.audit_entries_20261217, ims_archive.incident_images_20261217;

BEGIN;

CREATE SCHEMA IF NOT EXISTS ims_archive;

CREATE TEMP TABLE doomed ON COMMIT DROP AS
SELECT id FROM ims.incidents
WHERE id IN ('20261217201251-8633', '20261217100248-E7E7', '20261214103736-3AAA');

-- the safety stop
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM doomed;
  IF n <> 3 THEN
    RAISE EXCEPTION 'Stopped: found % of the 3 incidents. Nothing was changed.', n;
  END IF;
END $$;

-- the copies (a table that already exists stops the script: it has been run before)
CREATE TABLE ims_archive.incidents_20261217 AS
  SELECT i.* FROM ims.incidents i WHERE i.id IN (SELECT id FROM doomed);
CREATE TABLE ims_archive.audit_entries_20261217 AS
  SELECT a.* FROM ims.audit_entries a WHERE a.incident_id IN (SELECT id FROM doomed);
CREATE TABLE ims_archive.incident_images_20261217 AS
  SELECT m.* FROM ims.incident_images m WHERE m.incident_id IN (SELECT id FROM doomed);

-- the removal: audit entries first (they block the incident's deletion), then the incidents (pictures go with them)
DELETE FROM ims.audit_entries WHERE incident_id IN (SELECT id FROM doomed);
DELETE FROM ims.incidents WHERE id IN (SELECT id FROM doomed);

COMMIT;

-- what is left, and what was kept as a copy (the last statement, so this is the table the editor shows)
SELECT 'the 3 incidents still present' AS what, count(*)::int AS n FROM ims.incidents
  WHERE id IN ('20261217201251-8633', '20261217100248-E7E7', '20261214103736-3AAA')
UNION ALL SELECT 'copied: incidents', count(*)::int FROM ims_archive.incidents_20261217
UNION ALL SELECT 'copied: audit entries', count(*)::int FROM ims_archive.audit_entries_20261217
UNION ALL SELECT 'copied: pictures', count(*)::int FROM ims_archive.incident_images_20261217;
