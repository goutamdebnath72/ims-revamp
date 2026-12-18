-- 20_password_report.sql   (READ ONLY: it changes nothing)
--
-- WHO STILL HAS THE DEFAULT PASSWORD? The default of every account is: ID = the 6-digit ticket number, password = the SAIL P.No exactly as stored (capital letters count).
-- For each person this says which of these four is true:
--   default                        the password is the SAIL P.No (the default is still there)
--   changed (recorded)             the person changed it in the intranet's password page (public.password_meta has the record)
--   changed outside the module     it is NOT the P.No and no change was recorded: somebody set it by a script or by hand (this is the kind of case ticket 442223 was)
--   no password / unreadable hash  nothing usable is saved
-- It never shows a password or a hash. Checking a password costs about 0.06 second, so 6,372 people take about 6 minutes: the people are split in 6 PARTS (the ticket number's remainder when divided by 6).
-- Run it once for each part: change the number in the line  SELECT 0 AS part  to 0, 1, 2, 3, 4 and 5, run, and read the result (the counts first, then up to 300 names that are not default).
-- Needs the pgcrypto extension (Supabase has it in the schema "extensions").

DROP TABLE IF EXISTS pg_temp.cfg, pg_temp.recorded, pg_temp.state;

CREATE TEMP TABLE cfg AS SELECT 0 AS part, 6 AS parts;   -- <<< change 0 to 1, 2, 3, 4, 5 for the other parts

CREATE TEMP TABLE recorded (ticket_no text PRIMARY KEY, changed_at timestamptz);
DO $$
BEGIN
  IF to_regclass('public.password_meta') IS NOT NULL THEN
    EXECUTE 'INSERT INTO recorded SELECT ticket_no, changed_at FROM public.password_meta';
  END IF;
END $$;

CREATE TEMP TABLE state AS
SELECT u."ticketNo" AS ticket_no, u.name, r.changed_at,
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
  AND mod(CASE WHEN u."ticketNo" ~ '^[0-9]{6}$' THEN u."ticketNo"::int END, (SELECT parts FROM cfg)) = (SELECT part FROM cfg);


-- the answer: the counts first, then the names that are not default
SELECT * FROM (
  SELECT 1 AS k, state, count(*)::text AS ticket_no, '' AS name, NULL::timestamptz AS changed_at FROM state GROUP BY state
  UNION ALL
  (SELECT 2, state, ticket_no, name, changed_at FROM state WHERE state <> 'default' ORDER BY state, ticket_no LIMIT 300)
) t ORDER BY k, state, ticket_no;
