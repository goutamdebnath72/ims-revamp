-- sql/01_original_choice.sql
--
-- KEEP WHAT THE PERSON CHOSE. When an admin corrects an incident's type or priority, the type and priority the person first chose were lost (the audit line named only the new value). Two new columns on ims.incidents keep them,
-- so that "how often do users choose the wrong type, and which wrong types" can be answered later. Idempotent (safe to run twice). Run it in the Supabase SQL editor BEFORE the code that reads the columns goes live
-- (the application selects every column of the table, so the new code fails until the columns exist). Nothing is dropped or rewritten; it adds two nullable columns and fills them only where the answer is certain.
-- Portability note (Oracle later): varchar becomes VARCHAR2.

alter table ims.incidents add column if not exists original_type     varchar(120);
alter table ims.incidents add column if not exists original_priority varchar(10);

-- The incidents that were never corrected: their first choice IS what they hold now. A corrected one (an audit line "Incident Type changed ..." / "Priority changed ...") stays empty: its first choice is no longer known.
update ims.incidents i
   set original_type = t.name
  from ims.incident_types t
 where t.id = i."incidentTypeId"
   and i.original_type is null
   and not exists (select 1 from ims.audit_entries a where a."incidentId" = i.id and a.comment like '%Incident Type changed%');

update ims.incidents i
   set original_priority = i.priority
 where i.original_priority is null
   and not exists (select 1 from ims.audit_entries a where a."incidentId" = i.id and a.comment like '%Priority changed%');

-- Check afterwards (read-only): how many incidents have a first choice, and how many are unknown because they were corrected before this existed.
-- select count(*) filter (where original_type is not null) as type_known, count(*) filter (where original_type is null) as type_unknown,
--        count(*) filter (where original_priority is not null) as priority_known, count(*) filter (where original_priority is null) as priority_unknown from ims.incidents;
