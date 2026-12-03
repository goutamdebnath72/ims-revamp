-- sql/postgres/03_swap_schemas.sql
--
-- Atomic schema cutover (run ONLY after scripts/verify-phase2-equivalence.mjs passes).
-- Renames `ims` -> `ims_prisma_bak` and `ims_v2` -> `ims` in a single transaction,
-- then updates `ims.employee_role` to point to `ims.v_*` views.

BEGIN;

ALTER SCHEMA ims RENAME TO ims_prisma_bak;
ALTER SCHEMA ims_v2 RENAME TO ims;

CREATE OR REPLACE FUNCTION ims.employee_role(ticket text)
RETURNS text
LANGUAGE sql
STABLE
AS $function$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM ims.v_cit_executives     WHERE ticket_no = ticket) THEN 'sys_admin'
    WHEN EXISTS (SELECT 1 FROM ims.v_cit_non_executives WHERE ticket_no = ticket) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM ims.v_telecom_employees  WHERE ticket_no = ticket) THEN 'telecom_user'
    WHEN EXISTS (SELECT 1 FROM ims.v_etl_employees      WHERE ticket_no = ticket) THEN 'etl'
    ELSE 'standard'
  END
$function$;

GRANT EXECUTE ON FUNCTION ims.employee_role(text) TO ims_app;

COMMIT;

-- ============================================================================
-- INSTANT ROLLBACK (if anything unexpected happens after cutover):
-- ============================================================================
-- BEGIN;
-- ALTER SCHEMA ims RENAME TO ims_v2;
-- ALTER SCHEMA ims_prisma_bak RENAME TO ims;
-- COMMIT;
