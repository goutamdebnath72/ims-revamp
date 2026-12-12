-- sql/postgres/13_cit_role_roster.sql
--
-- WHO IS A SUPER ADMIN AND WHO IS AN ADMIN, by the owner's two lists (2026-12-11), not by department any more.
-- Until now every employee of department 98500 (C & IT) was a super admin (sys_admin) and every employee of 98540 (C & IT (TECH)) was an admin, so a person who joined the department became an administrator by himself, and a person the owner counts as C&IT but whom the intranet files under another department (ASHISH AGRAWAL, still in ELECTRICAL TECHNICAL LAB.) was missed.
-- Now:  ims.cit_roster holds exactly the two lists. The two views keep their names and columns, so ims.employee_role() and the app are unchanged; they simply read the roster.
--   15 executives on the list + ABHISHEK CHAKRABORTY (499529, kept by the owner until he says to remove him) = 16 -> sys_admin (super admin)
--    6 non-executives -> admin
-- Telecom and ETL stay decided by their departments, as before.
-- To change the lists later: INSERT / UPDATE / DELETE one row of ims.cit_roster (nothing else). A person's role is read when he signs in, so he signs out and in again to see it.
-- Run once, by hand, as the schema owner (postgres), on the live schema `ims`. Safe to run twice. The last query shows the result: 16 + 6, and no name mismatch.
-- On Oracle: the same table and two views, without the `ims.` prefix, with varchar2 and MERGE instead of ON CONFLICT.

BEGIN;

CREATE TABLE IF NOT EXISTS ims.cit_roster (
  ticket_no varchar(20)  PRIMARY KEY,
  ims_role  varchar(20)  NOT NULL,
  full_name varchar(100) NOT NULL,
  CONSTRAINT chk_cit_roster_role CHECK (ims_role IN ('sys_admin', 'admin'))
);

-- The two lists, exactly as the owner gave them. Running this again makes the table equal to them (a stale row is removed).
DELETE FROM ims.cit_roster WHERE ticket_no NOT IN (
  '498301', '498560', '498880', '498881', '499119', '499385', '499312', '499313', '499439', '499446', '499570', '442223', '442603', '490075', '490239',
  '340090', '341894', '342461', '342262', '342168', '335426',
  '499529'
);

INSERT INTO ims.cit_roster (ticket_no, ims_role, full_name) VALUES
  -- Executives: super admin
  ('498301', 'sys_admin', 'MOHD ANWAR ULLAH'),
  ('498560', 'sys_admin', 'RANA SAHA'),
  ('498880', 'sys_admin', 'RAKESH OJHA'),
  ('498881', 'sys_admin', 'SHYAMA PRASAD CHAKRABORTY'),
  ('499119', 'sys_admin', 'DEBAPRIYA DATTA'),
  ('499385', 'sys_admin', 'AVINASH KUMAR'),
  ('499312', 'sys_admin', 'MANISH KUMAR'),
  ('499313', 'sys_admin', 'SUDHIR KUMAR LAKRA'),
  ('499439', 'sys_admin', 'ASHISH AGRAWAL'),
  ('499529', 'sys_admin', 'ABHISHEK CHAKRABORTY'),  -- not on the owner's list, but still in C&IT: stays super admin until the owner says to remove him
  ('499446', 'sys_admin', 'DEBAJYOTI MANDAL'),
  ('499570', 'sys_admin', 'NABARUN GHOSH'),
  ('442223', 'sys_admin', 'TANMAY CHATTERJEE'),
  ('442603', 'sys_admin', 'ARGHYA PODDER'),
  ('490075', 'sys_admin', 'JYOTISH SAIKIA'),
  ('490239', 'sys_admin', 'ADARSH PATHAK'),
  -- Non-executives: admin
  ('340090', 'admin', 'BIPLAB SIKDAR'),
  ('341894', 'admin', 'BIPLAB SEN'),
  ('342461', 'admin', 'GOUTAM DEBNATH'),
  ('342262', 'admin', 'KAJAL SHOME'),
  ('342168', 'admin', 'PIJUSH KANTI DAS'),
  ('335426', 'admin', 'ANUP KUMAR SARKAR')
ON CONFLICT (ticket_no) DO UPDATE SET ims_role = EXCLUDED.ims_role, full_name = EXCLUDED.full_name;

GRANT SELECT ON ims.cit_roster TO ims_app;

-- The employee is still looked up in the intranet (LEFT JOIN: his department may be any, as for ASHISH AGRAWAL).
CREATE OR REPLACE VIEW ims.v_cit_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM ims.cit_roster r
  JOIN public."user" u ON u."ticketNo" = r.ticket_no
  LEFT JOIN public.departments d ON d.id = u."departmentId"
 WHERE r.ims_role = 'sys_admin';

CREATE OR REPLACE VIEW ims.v_cit_non_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM ims.cit_roster r
  JOIN public."user" u ON u."ticketNo" = r.ticket_no
  LEFT JOIN public.departments d ON d.id = u."departmentId"
 WHERE r.ims_role = 'admin';

COMMIT;

-- Check (read-only): expect  sys_admin 16, admin 6, and zero rows in the second query (no ticket missing from the intranet, no name that differs).
SELECT ims.employee_role(u."ticketNo") AS ims_role, count(*) AS people
  FROM ims.cit_roster r JOIN public."user" u ON u."ticketNo" = r.ticket_no
 GROUP BY 1 ORDER BY 1;

SELECT r.ticket_no, r.full_name AS roster_name, u.name AS intranet_name
  FROM ims.cit_roster r LEFT JOIN public."user" u ON u."ticketNo" = r.ticket_no
 WHERE u."ticketNo" IS NULL OR upper(trim(u.name)) <> r.full_name;

-- Rollback (back to "everyone of the two departments", as before):
-- BEGIN;
-- CREATE OR REPLACE VIEW ims.v_cit_executives AS SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name FROM public."user" u JOIN public.departments d ON d.id = u."departmentId" WHERE d.code = 98500;
-- CREATE OR REPLACE VIEW ims.v_cit_non_executives AS SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name FROM public."user" u JOIN public.departments d ON d.id = u."departmentId" WHERE d.code = 98540;
-- DROP TABLE ims.cit_roster;
-- COMMIT;
