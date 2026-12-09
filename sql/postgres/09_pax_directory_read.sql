-- sql/postgres/09_pax_directory_read.sql
--
-- Lets the IMS read the PAX directory (public.pax_directory) that the HOD of C&IT, or a person the HOD delegates, keeps in the intranet's PAX admin panel. It is the ONE master list of PAX numbers; the Raise form reads it instead of keeping a copy.
-- The table is closed on purpose (row level security on, nothing granted to anon / authenticated), and only the intranet's own login reads it. This opens a narrow, READ-ONLY door for the IMS login (ims_app):
--   * column-level SELECT on three columns only: dept_name, location, number (not the notes, the source or the printed label);
--   * one SELECT policy for ims_app (row level security would otherwise show it no row at all).
-- ims_app cannot insert, change or delete a row; the intranet's panel stays the only place where the list is edited. Nothing else on the table changes.
-- Run once, by hand, as the schema owner (postgres), in the Supabase SQL editor. Safe to run twice. The Raise form works without it (it then offers only the numbers it has seen at that location, ims.location_pax).
-- Postgres only (the policy has no Oracle form; on Oracle the same door is a view or a VPD policy, decided when the move happens).

BEGIN;

GRANT SELECT (dept_name, location, "number") ON public.pax_directory TO ims_app;

DROP POLICY IF EXISTS ims_app_read ON public.pax_directory;
CREATE POLICY ims_app_read ON public.pax_directory FOR SELECT TO ims_app USING (true);

COMMIT;

-- Rollback (the Raise form then falls back to what it has seen itself):
-- DROP POLICY ims_app_read ON public.pax_directory;
-- REVOKE SELECT (dept_name, location, "number") ON public.pax_directory FROM ims_app;
