-- sql/postgres/08_location_pax.sql
--
-- The PAX directory that builds itself (lib/raise-pax.ts, lib/locationPaxRepo.ts, app/api/location-pax).
-- Every incident raised with a department PAX (five digits, starting with 4) leaves one SIGHTING: "this department, this location, this PAX, seen on this day". A PAX is not a person's number (several people share a location's desk phones),
-- so NO ticket number is kept. One location may have many PAX numbers; the same PAX seen again on the same day is the same row.
-- The table is LOCKED: the application login (ims_app) is given SELECT and INSERT only, so it can add rows but never change or delete one. A wrong entry can only be corrected here, by the schema owner.
-- Typing mistakes: people often type a PAX carelessly, so the form offers a PAX only after it has been seen on 2 different days at that location (a one-off typing never reaches that). The count is simply the number of rows per PAX.
-- The primary key (department_code, location_key, pax_no, seen_on) is also the index the form's lookup uses, so no other index is needed.
-- Run once, by hand, as the schema owner, on the live schema `ims` (like the other numbered files). It is safe to run twice. The form works without it (nothing recorded, nothing offered).
-- Plain SQL, so it runs unchanged on Oracle (drop the `ims.` prefix; use varchar2 for varchar).

BEGIN;

CREATE TABLE IF NOT EXISTS ims.location_pax (
  department_code integer      NOT NULL,
  location_key    varchar(255) NOT NULL,
  location        varchar(255) NOT NULL,
  pax_no          varchar(5)   NOT NULL,
  seen_on         varchar(10)  NOT NULL,
  PRIMARY KEY (department_code, location_key, pax_no, seen_on)
);

-- Locked for the application: add and read, never change or delete.
GRANT SELECT, INSERT ON ims.location_pax TO ims_app;

COMMIT;

-- Rollback (the Contact Number box then simply offers nothing):
-- DROP TABLE ims.location_pax;
