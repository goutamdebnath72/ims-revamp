-- 21_password_reset_to_default.sql   (CHANGES PASSWORDS: run 20_password_report.sql first and read it)
--
-- GIVES BACK THE DEFAULT: ID = the 6-digit ticket number (it already is the ID of every account; this script only checks it and tells you about any that is not 6 digits),
-- password = the person's SAIL P.No, exactly as stored (capital letters count), saved as a bcrypt hash the way the apps save it, so IMS, ESS and the intranet all accept it.
--
-- WHO IS RESET is chosen by the line  SELECT 'outside' AS scope  below:
--   'outside'  (recommended) only the people whose password is NOT the P.No and was NOT changed in the intranet's password page: somebody set it by a script or by hand (ticket 442223 was like that).
--              People who changed their own password properly keep it. An account with NO password at all is left alone (it may have been locked on purpose); 'all' gives it the P.No too.
--   'all'      EVERYBODY who is not already on the default, including those who changed their password themselves in the password page. Their own password stops working and goes back
--              to the P.No, which many people know (the intranet's own notes say the P.No default is to be changed). The record of their changes in public.password_meta is removed, so their 180-day clock starts again.
-- Checking and hashing take about 0.06 second a person, so the people are split in 6 PARTS (the ticket number's remainder when divided by 6). Run it for part 0, 1, 2, 3, 4 and 5:
-- change the number in the line  SELECT 0 AS part  each time. Running a part twice is harmless (the people already on the default are skipped).
--
-- SAFETY, in ONE transaction per run (all or nothing):
--   * stops, changing nothing, if more than 1500 people would be reset in one run;
--   * before it changes anyone it saves the OLD password hash (and the old password_meta row) of each person in the schema ims_archive (tables with today's date); the first saved copy of a person is never overwritten;
--     those tables are closed to the browser (row level security, nothing granted). To put one person back:
--       UPDATE public."user" u SET password = b.old_password FROM ims_archive.user_passwords_20261218 b WHERE b.ticket_no = u."ticketNo" AND u."ticketNo" = '442223';
--   * people without a P.No are skipped and listed in the answer. Open sign-ins stay open until they end.
-- Needs the pgcrypto extension (Supabase has it in the schema "extensions").

DROP TABLE IF EXISTS pg_temp.answer;

BEGIN;

CREATE TEMP TABLE cfg ON COMMIT DROP AS SELECT 'outside'::text AS scope, 0 AS part, 6 AS parts;   -- <<< scope: 'outside' or 'all'; part: 0 to 5

CREATE SCHEMA IF NOT EXISTS ims_archive;
CREATE TABLE IF NOT EXISTS ims_archive.user_passwords_20261218 (
  ticket_no text PRIMARY KEY, old_password text, state_before text, saved_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ims_archive.password_meta_20261218 (ticket_no text PRIMARY KEY, changed_at timestamptz, history jsonb);
ALTER TABLE ims_archive.user_passwords_20261218 ENABLE ROW LEVEL SECURITY;
ALTER TABLE ims_archive.password_meta_20261218 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ims_archive.user_passwords_20261218, ims_archive.password_meta_20261218 FROM anon, authenticated;

CREATE TEMP TABLE recorded (ticket_no text PRIMARY KEY) ON COMMIT DROP;
DO $$
BEGIN
  IF to_regclass('public.password_meta') IS NOT NULL THEN
    EXECUTE 'INSERT INTO recorded SELECT ticket_no FROM public.password_meta';
  END IF;
END $$;

CREATE TEMP TABLE todo ON COMMIT DROP AS
SELECT u.id, u."ticketNo" AS ticket_no, btrim(u."sailPNo") AS pno, u.password AS old_password,
  CASE
    WHEN u.password IS NULL OR u.password = '' THEN 'no password'
    WHEN u.password !~ '^\$2[aby]\$' THEN 'unreadable hash'
    WHEN extensions.crypt(btrim(u."sailPNo"), u.password) = u.password THEN 'default'
    WHEN r.ticket_no IS NOT NULL THEN 'changed (recorded)'
    ELSE 'changed outside the module'
  END AS state
FROM public."user" u
LEFT JOIN recorded r ON r.ticket_no = u."ticketNo"
WHERE u."ticketNo" ~ '^[0-9]{6}$'
  AND u."sailPNo" IS NOT NULL AND btrim(u."sailPNo") <> ''
  AND mod(CASE WHEN u."ticketNo" ~ '^[0-9]{6}$' THEN u."ticketNo"::int END, (SELECT parts FROM cfg)) = (SELECT part FROM cfg);

DELETE FROM todo WHERE state = 'default'
   OR ((SELECT scope FROM cfg) = 'outside' AND state NOT IN ('changed outside the module', 'unreadable hash'));

-- the safety stop
DO $$
DECLARE n integer;
BEGIN
  IF (SELECT scope FROM cfg) NOT IN ('outside', 'all') THEN RAISE EXCEPTION 'Stopped: scope must be outside or all. Nothing was changed.'; END IF;
  SELECT count(*) INTO n FROM todo;
  IF n > 1500 THEN RAISE EXCEPTION 'Stopped: % people would be reset in this run (more than 1500). Nothing was changed.', n; END IF;
END $$;

-- 1. the copies of what is about to change (a person already saved keeps the first copy)
INSERT INTO ims_archive.user_passwords_20261218 (ticket_no, old_password, state_before)
SELECT ticket_no, old_password, state FROM todo ON CONFLICT (ticket_no) DO NOTHING;
DO $$
BEGIN
  IF to_regclass('public.password_meta') IS NOT NULL THEN
    EXECUTE 'INSERT INTO ims_archive.password_meta_20261218 SELECT m.ticket_no, m.changed_at, m.history FROM public.password_meta m WHERE m.ticket_no IN (SELECT ticket_no FROM todo) ON CONFLICT (ticket_no) DO NOTHING';
  END IF;
END $$;

-- 2. the new password: the P.No itself, hashed with bcrypt (cost 10, like the apps)
UPDATE public."user" u
SET password = extensions.crypt(t.pno, extensions.gen_salt('bf', 10))
FROM todo t
WHERE u.id = t.id;

-- 3. the record of their own changes no longer fits (their password is the default again): their 180-day clock starts again
DO $$
BEGIN
  IF to_regclass('public.password_meta') IS NOT NULL THEN
    EXECUTE 'DELETE FROM public.password_meta WHERE ticket_no IN (SELECT ticket_no FROM todo)';
  END IF;
END $$;

-- the answer (shown after the commit): what was reset in this run, and what was skipped
CREATE TEMP TABLE answer AS
  SELECT 'reset in this run (was: ' || state || ')' AS what, count(*)::int AS n FROM todo GROUP BY state
  UNION ALL SELECT 'skipped: no SAIL P.No', count(*)::int FROM public."user" WHERE "ticketNo" ~ '^[0-9]{6}$' AND ("sailPNo" IS NULL OR btrim("sailPNo") = '')
                                AND mod(CASE WHEN "ticketNo" ~ '^[0-9]{6}$' THEN "ticketNo"::int END, (SELECT parts FROM cfg)) = (SELECT part FROM cfg)
  UNION ALL SELECT 'skipped: ticket is not 6 digits', count(*)::int FROM public."user" WHERE "ticketNo" !~ '^[0-9]{6}$';

COMMIT;

SELECT * FROM answer;   -- the last statement, so this is the table the editor shows
