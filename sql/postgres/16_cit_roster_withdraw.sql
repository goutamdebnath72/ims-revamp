-- sql/postgres/16_cit_roster_withdraw.sql
--
-- WITHDRAWING A PERSON'S ADMIN / SUPER ADMIN RIGHT IN IMS DELETES NOTHING (owner, 2026-12-12).
-- The intranet's "IMS access manager" used to DELETE the person's line of ims.cit_roster. Now it only MARKS it withdrawn (when, by whom, and why: retired / deceased / transferred / suspended), and the two views
-- (ims.v_cit_executives, ims.v_cit_non_executives, which ims.employee_role() reads) skip a withdrawn line, so the right stops at once. The line itself stays for ever, because IMS still needs it to show, on the incidents
-- the person handled in the past, that the person was a call taker (Call received by / Last comment by). Nothing else in IMS refers to the roster: no incident, no comment, no user is touched or removed.
-- Authorising the person again simply clears the mark.
-- Run once, by hand, as the schema owner (postgres), on the live schema `ims`, AFTER 13_cit_role_roster.sql. Safe to run twice. Run it BEFORE the new IMS access manager is used (the intranet's list reads these columns).

BEGIN;

ALTER TABLE ims.cit_roster ADD COLUMN IF NOT EXISTS withdrawn_at        timestamptz;
ALTER TABLE ims.cit_roster ADD COLUMN IF NOT EXISTS withdrawn_by_ticket varchar(20);
ALTER TABLE ims.cit_roster ADD COLUMN IF NOT EXISTS withdrawn_by_name   varchar(100);
ALTER TABLE ims.cit_roster ADD COLUMN IF NOT EXISTS withdraw_reason     varchar(20);

ALTER TABLE ims.cit_roster DROP CONSTRAINT IF EXISTS chk_cit_roster_reason;
ALTER TABLE ims.cit_roster ADD CONSTRAINT chk_cit_roster_reason CHECK (withdraw_reason IS NULL OR withdraw_reason IN ('retired', 'deceased', 'transferred', 'suspended'));

-- A withdrawn line has all four marks, an active one none.
ALTER TABLE ims.cit_roster DROP CONSTRAINT IF EXISTS chk_cit_roster_withdrawn;
ALTER TABLE ims.cit_roster ADD CONSTRAINT chk_cit_roster_withdrawn CHECK (
  (withdrawn_at IS NULL AND withdrawn_by_ticket IS NULL AND withdraw_reason IS NULL)
  OR (withdrawn_at IS NOT NULL AND withdrawn_by_ticket IS NOT NULL AND withdraw_reason IS NOT NULL)
);

-- The two views now read ACTIVE lines only. Same names and columns as before, so ims.employee_role() and the app are unchanged.
CREATE OR REPLACE VIEW ims.v_cit_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM ims.cit_roster r
  JOIN public."user" u ON u."ticketNo" = r.ticket_no
  LEFT JOIN public.departments d ON d.id = u."departmentId"
 WHERE r.ims_role = 'sys_admin' AND r.withdrawn_at IS NULL;

CREATE OR REPLACE VIEW ims.v_cit_non_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM ims.cit_roster r
  JOIN public."user" u ON u."ticketNo" = r.ticket_no
  LEFT JOIN public.departments d ON d.id = u."departmentId"
 WHERE r.ims_role = 'admin' AND r.withdrawn_at IS NULL;

GRANT SELECT ON ims.cit_roster TO ims_app;

COMMIT;

-- Check (read-only): expect  sys_admin 16, admin 6 (nobody is withdrawn yet), and the four columns present.
SELECT ims.employee_role(u."ticketNo") AS ims_role, count(*) AS people
  FROM ims.cit_roster r JOIN public."user" u ON u."ticketNo" = r.ticket_no
 GROUP BY 1 ORDER BY 1;

-- Rollback (back to the deleting behaviour; do this only after re-activating or deleting every withdrawn line yourself):
-- BEGIN;
-- CREATE OR REPLACE VIEW ims.v_cit_executives AS SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name FROM ims.cit_roster r JOIN public."user" u ON u."ticketNo" = r.ticket_no LEFT JOIN public.departments d ON d.id = u."departmentId" WHERE r.ims_role = 'sys_admin';
-- CREATE OR REPLACE VIEW ims.v_cit_non_executives AS SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name FROM ims.cit_roster r JOIN public."user" u ON u."ticketNo" = r.ticket_no LEFT JOIN public.departments d ON d.id = u."departmentId" WHERE r.ims_role = 'admin';
-- ALTER TABLE ims.cit_roster DROP COLUMN withdrawn_at, DROP COLUMN withdrawn_by_ticket, DROP COLUMN withdrawn_by_name, DROP COLUMN withdraw_reason;
-- COMMIT;
