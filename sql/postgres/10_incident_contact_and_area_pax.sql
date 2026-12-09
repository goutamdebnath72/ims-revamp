-- sql/postgres/10_incident_contact_and_area_pax.sql
--
-- Two numbers the Raise form asks for were never kept with the incident:
--   contact_no  the contact number typed for THIS incident (a CUG mobile, or the department PAX). Until now it was checked and thrown away, so the admin and the vendor saw only the number registered for the person in the intranet.
--   area_pax    an executive's optional PAX of the affected area, given with the executive's confirmation that it is working, so the admin or a vendor can talk to the people there (lib/raise-area-pax.ts).
-- Both are plain nullable text columns on ims.incidents; older incidents simply have none. The application login already has its rights on the table, which cover new columns.
-- RUN THIS BEFORE the new code reaches the server (the code names these columns in every read of an incident).
-- Run once, by hand, as the schema owner, on the live schema `ims`. Safe to run twice. Plain SQL: on Oracle, drop the `ims.` prefix and the IF NOT EXISTS, and use varchar2.

BEGIN;

ALTER TABLE ims.incidents ADD COLUMN IF NOT EXISTS contact_no varchar(20);
ALTER TABLE ims.incidents ADD COLUMN IF NOT EXISTS area_pax   varchar(5);

COMMIT;

-- Rollback:
-- ALTER TABLE ims.incidents DROP COLUMN area_pax, DROP COLUMN contact_no;
