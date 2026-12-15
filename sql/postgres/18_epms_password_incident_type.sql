-- 18_epms_password_incident_type.sql
--
-- ADDS THE INCIDENT TYPE "EPMS PASSWORD" (owner, 2026-12-13). It is a General type (not in SYSTEM_INCIDENT_TYPES), so admins and sup-admins both see its incidents.
-- On the Raise page the app asks one question first (lib/epms-triage.ts): a person who only wants the EPMS password reset is told that C&IT does not do it and
-- is shown the executive who does (Dashrath Rawani, HR: only his ticket number is in lib/epms-triage.ts, his name and designation are read from the database); anyone else raises the incident as usual.
--
-- Safe to run more than once: it adds the type only if it is not there already. It changes nothing else.
-- Run it ONCE in the Supabase SQL editor.

INSERT INTO ims.incident_types (id, name)
SELECT 'c' || substr(md5(random()::text || clock_timestamp()::text), 1, 24), 'EPMS PASSWORD'
WHERE NOT EXISTS (SELECT 1 FROM ims.incident_types WHERE upper(name) = 'EPMS PASSWORD');

-- shows the type (one row)
SELECT id, name FROM ims.incident_types WHERE upper(name) = 'EPMS PASSWORD';
