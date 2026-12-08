-- sql/postgres/06_fix_truncated_job_title.sql
--
-- One incident's job title was saved cut off: the Raise form used to stop a title at 25 letters, so "Internet(google) not available" was stored as "Internet(google) not avai".
-- This puts the whole word back for that one incident (20261126155412-49BC, raised 26 Nov 2026). Nothing else is touched.
-- Run once, by hand, as the schema owner, on the live schema `ims` (like the other numbered files). It is safe to run twice: it only changes the row while it still holds the cut-off text.
-- Plain SQL, so the same statement runs unchanged on Oracle (drop the `ims.` prefix there).

BEGIN;

UPDATE ims.incidents
   SET job_title = 'Internet(google) not available'
 WHERE id = '20261126155412-49BC'
   AND job_title = 'Internet(google) not avai';

COMMIT;
