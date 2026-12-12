-- 17_delete_general_incidents.sql
--
-- A FRESH START for the "General" incidents (owner's decision, 2026-12-12): the raise page, the troubleshooting and the closing steps were all rebuilt, so
-- the incidents raised under the old rules are removed and new ones will be raised the new way.
--
-- WHAT "GENERAL" MEANS is the app's own rule (lib/incident-helpers.ts, SYSTEM_INCIDENT_TYPES): every incident whose type is NOT one of the 15 System types
-- (the SAP FUNCTIONAL ones, SAP-CHANGE MGMT(TR), SAP-ROLE MGMT, SAP-USER ACCESS MGMT, JAGRITI, SBI PAYMENT GATEWAY). Those System incidents are NOT touched.
-- Note: by that rule "SAP PASSWORD/AUTHENTICATION" is General too, so it goes with them. To keep it, remove the "-- KEEP" marker in front of the line below.
--
-- WHAT IT DOES, in ONE transaction (all or nothing):
--   1. makes a copy of everything it is about to delete in the schema ims_archive (tables with today's date in the name), so nothing is lost for good;
--   2. deletes the audit entries (comments, status changes) of those incidents, then the incidents themselves (their pictures go with them by the table's own rule);
--   3. shows what is left.
-- It stops by itself, changing nothing, if it would delete more than 100 incidents (a sign that something is not as expected).
-- Untouched: System incidents, the remembered places (ims.location_memory), PAX sightings, people, departments, types, the C&IT roster and everything of the other two apps.
-- Run it ONCE, in the Supabase SQL editor. Running it a second time stops at the first step (the copy tables already exist) and changes nothing.
-- To drop the copies later, when you are sure:  DROP SCHEMA ims_archive CASCADE;

BEGIN;

CREATE SCHEMA IF NOT EXISTS ims_archive;

-- the incidents to remove: every type except the System list (compared without regard to capitals, as the app does)
CREATE TEMP TABLE doomed ON COMMIT DROP AS
SELECT i.id
FROM ims.incidents i
JOIN ims.incident_types t ON t.id = i.incident_type_id
WHERE upper(t.name) <> ALL (ARRAY[
  'SAP FUNCTIONAL', 'SAP FUNCTIONAL - BI', 'SAP FUNCTIONAL - CO', 'SAP FUNCTIONAL - FI', 'SAP FUNCTIONAL - MM/SRM',
  'SAP FUNCTIONAL - PM', 'SAP FUNCTIONAL - PP', 'SAP FUNCTIONAL - QM', 'SAP FUNCTIONAL - RE', 'SAP FUNCTIONAL - SD',
  'SAP-CHANGE MGMT(TR)', 'SAP-ROLE MGMT', 'SAP-USER ACCESS MGMT', 'JAGRITI', 'SBI PAYMENT GATEWAY'
])
-- KEEP  AND upper(t.name) <> 'SAP PASSWORD/AUTHENTICATION'
;

-- the safety stop
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM doomed;
  IF n > 100 THEN
    RAISE EXCEPTION 'Stopped: % incidents would be deleted (more than the 100 expected). Nothing was changed.', n;
  END IF;
END $$;

-- 1. the copies (a table that already exists stops the script: it has been run before)
CREATE TABLE ims_archive.incidents_20261212 AS
  SELECT i.* FROM ims.incidents i WHERE i.id IN (SELECT id FROM doomed);
CREATE TABLE ims_archive.audit_entries_20261212 AS
  SELECT a.* FROM ims.audit_entries a WHERE a.incident_id IN (SELECT id FROM doomed);
CREATE TABLE ims_archive.incident_images_20261212 AS
  SELECT m.* FROM ims.incident_images m WHERE m.incident_id IN (SELECT id FROM doomed);

-- 2. the removal: the audit entries first (they point at the incidents and block their deletion), then the incidents (their pictures go with them)
DELETE FROM ims.audit_entries WHERE incident_id IN (SELECT id FROM doomed);
DELETE FROM ims.incidents WHERE id IN (SELECT id FROM doomed);

COMMIT;

-- 3. what is left, and what was kept as a copy (after the commit; the last statement, so this is the table the editor shows)
SELECT 'incidents left' AS what, count(*)::int AS n FROM ims.incidents
UNION ALL SELECT 'audit entries left', count(*)::int FROM ims.audit_entries
UNION ALL SELECT 'copied: incidents', count(*)::int FROM ims_archive.incidents_20261212
UNION ALL SELECT 'copied: audit entries', count(*)::int FROM ims_archive.audit_entries_20261212
UNION ALL SELECT 'copied: pictures', count(*)::int FROM ims_archive.incident_images_20261212;
