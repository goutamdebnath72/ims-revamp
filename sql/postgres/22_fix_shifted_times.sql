-- 22_fix_shifted_times.sql
--
-- PUTS RIGHT THE TIMES OF INCIDENTS RAISED FROM AN INDIAN LAPTOP (found 2026-12-18): an incident raised at 10:11 AM showed "3:41 PM", 5 hours 30 minutes late.
-- The cause (fixed in lib/db/postgres/dataSource.ts): a laptop in India stored its own wall-clock time (10:11) where the pages expect UTC (04:41); Vercel stores UTC, so incidents raised on the site were always right.
--
-- WHICH INCIDENTS: only those whose stored "reported on" has the very same time of day as the time inside the incident number (20261218101156-6121 -> 10:11:56). That is the sign of the wrong kind of storage:
-- the incident number is made from the Indian time, so a correct row holds that time minus 5:30. Only incidents from 17 Dec 2026 on are looked at.
-- WHAT IT DOES, in ONE transaction (all or nothing):
--   1. stops, changing nothing, if it finds more than 10 such incidents (not what was expected);
--   2. copies those incidents and their audit entries (and pictures) into the schema ims_archive (tables with today's date in the name), so nothing is lost for good;
--   3. moves every time of those incidents back by 5 hours 30 minutes: reported on, shift date, the time of each audit entry (and its edit time), and the time of each picture;
--   4. shows what was changed.
-- Running it a second time changes nothing (the corrected incidents no longer show the sign), but it stops at step 2 if the copy tables exist: that is meant.
-- Run it ONCE, in the Supabase SQL editor. Do it AFTER the new IMS code is running, or the next incident raised from a laptop will be shifted again.

BEGIN;

CREATE SCHEMA IF NOT EXISTS ims_archive;

CREATE TEMP TABLE shifted ON COMMIT DROP AS
SELECT id FROM ims.incidents
WHERE reported_on >= '2026-12-17'
  AND to_char(reported_on, 'HH24MISS') = substr(id, 9, 6);

-- the safety stop
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM shifted;
  IF n > 10 THEN
    RAISE EXCEPTION 'Stopped: % incidents look shifted (more than the 10 expected). Nothing was changed.', n;
  END IF;
END $$;

-- 2. the copies (a table that already exists stops the script: it has been run before)
CREATE TABLE ims_archive.incidents_time_20261218 AS SELECT i.* FROM ims.incidents i WHERE i.id IN (SELECT id FROM shifted);
CREATE TABLE ims_archive.audit_entries_time_20261218 AS SELECT a.* FROM ims.audit_entries a WHERE a.incident_id IN (SELECT id FROM shifted);
CREATE TABLE ims_archive.incident_images_time_20261218 AS SELECT m.* FROM ims.incident_images m WHERE m.incident_id IN (SELECT id FROM shifted);

-- 3. back by 5 hours 30 minutes
UPDATE ims.incidents SET reported_on = reported_on - interval '5 hours 30 minutes', shift_date = shift_date - interval '5 hours 30 minutes'
WHERE id IN (SELECT id FROM shifted);
UPDATE ims.audit_entries SET entry_at = entry_at - interval '5 hours 30 minutes', edited_at = edited_at - interval '5 hours 30 minutes'
WHERE incident_id IN (SELECT id FROM shifted);
UPDATE ims.incident_images SET created_at = created_at - interval '5 hours 30 minutes'
WHERE incident_id IN (SELECT id FROM shifted);

COMMIT;

-- 4. what was changed (the last statement, so this is the table the editor shows): the incident, its time before (from the copy) and now
SELECT c.id, to_char(c.reported_on, 'YYYY-MM-DD HH24:MI:SS') AS reported_on_before, to_char(i.reported_on, 'YYYY-MM-DD HH24:MI:SS') AS reported_on_now,
       (SELECT count(*)::int FROM ims_archive.audit_entries_time_20261218 a WHERE a.incident_id = c.id) AS audit_entries_moved
FROM ims_archive.incidents_time_20261218 c JOIN ims.incidents i ON i.id = c.id ORDER BY c.id;
