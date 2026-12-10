-- sql/postgres/11_incident_list_indexes.sql
--
-- Two indexes that the incident lists use and had none (lib/incident-repo-typeorm.ts):
--  - incidents.affected_ticket_no: an employee's own list asks "raised by me OR raised on my behalf (affected_ticket_no = my ticket)" (lib/on-behalf.ts);
--  - incidents.reported_on (newest first): every list is sorted by it and the date filters read it.
-- Both are plain indexes: they change no data and no answer, only how fast the database finds the rows once the table is large. The foreign-key columns already have theirs (sql/postgres/02_typeorm_copy_schema.sql).
-- Run once, by hand, as the schema owner, on the live schema `ims`. Safe to run twice. Nothing in the app depends on it.
-- Plain SQL: on Oracle drop the `ims.` prefix and the `IF NOT EXISTS` (Oracle has no such clause) and write `reported_on DESC` as it is.

CREATE INDEX IF NOT EXISTS idx_incidents_aff_ticket ON ims.incidents (affected_ticket_no);
CREATE INDEX IF NOT EXISTS idx_incidents_reported_on ON ims.incidents (reported_on DESC);
