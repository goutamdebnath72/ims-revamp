-- sql/postgres/04_sail_pno_index_and_view.sql
--
-- Creates partial case-insensitive B-tree indexes on SAIL Personal Numbers
-- in both Intranet (`public."user"`) and IMS (`ims.users`), plus a fast
-- union-all view `ims.v_all_sail_pno` used by Multi-User SAP ID verification.

BEGIN;

CREATE INDEX IF NOT EXISTS idx_public_user_lower_sail_pno
  ON public."user" (LOWER("sailPNo"))
  WHERE "sailPNo" IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ims_users_lower_sail_pno
  ON ims.users (LOWER(sail_p_no))
  WHERE sail_p_no IS NOT NULL;

CREATE OR REPLACE VIEW ims.v_all_sail_pno AS
SELECT LOWER("sailPNo") AS sail_p_no_lower
  FROM public."user"
 WHERE "sailPNo" IS NOT NULL
UNION ALL
SELECT LOWER(sail_p_no) AS sail_p_no_lower
  FROM ims.users
 WHERE sail_p_no IS NOT NULL;

GRANT SELECT ON ims.v_all_sail_pno TO ims_app;

COMMIT;
