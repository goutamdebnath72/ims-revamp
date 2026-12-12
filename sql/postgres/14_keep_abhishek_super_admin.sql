-- sql/postgres/14_keep_abhishek_super_admin.sql
--
-- ABHISHEK CHAKRABORTY (499529) is still in C&IT, so he stays a super admin until the owner says to remove him (2026-12-12).
-- 13_cit_role_roster.sql had left him out (he is not on the owner's list), so he became an ordinary employee. This adds him back to ims.cit_roster; 13 now lists him too, so running 13 again gives the same result.
-- Run once, by hand, as the schema owner (postgres). Safe to run twice. To remove him later:  DELETE FROM ims.cit_roster WHERE ticket_no = '499529';

INSERT INTO ims.cit_roster (ticket_no, ims_role, full_name)
VALUES ('499529', 'sys_admin', 'ABHISHEK CHAKRABORTY')
ON CONFLICT (ticket_no) DO UPDATE SET ims_role = EXCLUDED.ims_role, full_name = EXCLUDED.full_name;

-- Check: expect sys_admin 16 and admin 6.
SELECT ims.employee_role(u."ticketNo") AS ims_role, count(*) AS people
  FROM ims.cit_roster r JOIN public."user" u ON u."ticketNo" = r.ticket_no
 GROUP BY 1 ORDER BY 1;
