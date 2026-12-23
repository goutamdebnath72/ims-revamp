-- 23_bams_incident_type.sql
--
-- RENAMES THE INCIDENT TYPE "BIOMETRIC" TO "BAMS" (owner, 2026-12-23). One row is renamed, so every incident that was raised as Biometric shows BAMS from now on, and the dropdown (raise form, search form, admin's change-type list) lists BAMS where Biometric stood.
-- The app's one place for the name is lib/bams-type.ts; it accepts both names, so this script and the new code may go live in either order. The Biometric AMC team and its login are not renamed (they are a vendor, not a type).
-- If there is no BIOMETRIC row (or BAMS already exists) it adds / keeps just one BAMS row. It also fixes the "first choice of the person" column (original_type, sql/01) where it holds the old name.
-- Safe to run more than once. Run it ONCE in the Supabase SQL editor.

-- 1. rename the old row, when BAMS is not there yet
UPDATE ims.incident_types
   SET name = 'BAMS'
 WHERE upper(name) = 'BIOMETRIC'
   AND NOT EXISTS (SELECT 1 FROM ims.incident_types WHERE upper(name) = 'BAMS');

-- 2. when there was no old row at all, add BAMS
INSERT INTO ims.incident_types (id, name)
SELECT 'c' || substr(md5(random()::text || clock_timestamp()::text), 1, 24), 'BAMS'
WHERE NOT EXISTS (SELECT 1 FROM ims.incident_types WHERE upper(name) = 'BAMS');

-- 3. the type each person first chose
UPDATE ims.incidents SET original_type = 'BAMS' WHERE upper(original_type) = 'BIOMETRIC';

-- shows the types (BAMS must be there once, BIOMETRIC not at all)
SELECT id, name FROM ims.incident_types WHERE upper(name) IN ('BAMS', 'BIOMETRIC');
