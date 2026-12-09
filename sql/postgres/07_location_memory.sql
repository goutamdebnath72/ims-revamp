-- sql/postgres/07_location_memory.sql
--
-- The table behind the Raise form's Location suggestions (lib/locationMemoryRepo.ts, lib/raise-location.ts, app/api/location-memory).
-- One row per person and place. A non-executive (ticket number not starting with 4) keeps ONE place, the last one used: the box opens with it, and a different place replaces it. An executive keeps up to 10 places, and picks among them with a chevron in the box.
-- `department_code` is the person's department when the place was used; a person who has since moved to another department is offered nothing, and those old rows are erased the next time they raise an incident.
-- The primary key (ticket_no, place_key) is also the index the form's lookup uses, so no other index is needed.
-- Run once, by hand, as the schema owner, on the live schema `ims` (like the other numbered files). It is safe to run twice. The form works without it (no suggestions, nothing saved); it begins to remember once the table exists.
-- Plain SQL (window function, no vendor syntax), so it runs unchanged on Oracle (drop the `ims.` prefix there; in Oracle write `timestamp` as is and `varchar2` for `varchar`).

BEGIN;

CREATE TABLE IF NOT EXISTS ims.location_memory (
  ticket_no       varchar(32)  NOT NULL,
  place_key       varchar(255) NOT NULL,
  place           varchar(255) NOT NULL,
  department_code integer      NOT NULL,
  used_at         timestamp    NOT NULL,
  PRIMARY KEY (ticket_no, place_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON ims.location_memory TO ims_app;

-- Start everybody with what the incidents already say, under the department they are in now: the last place for a non-executive, the last 10 for an executive.
INSERT INTO ims.location_memory (ticket_no, place_key, place, department_code, used_at)
SELECT r.ticket_no, r.place_key, r.place, r.department_code, r.used_at
  FROM (
        SELECT t.ticket_no, t.place_key, t.place, t.department_code, t.used_at,
               ROW_NUMBER() OVER (PARTITION BY t.ticket_no ORDER BY t.used_at DESC) AS rn
          FROM (
                SELECT u.ticket_no,
                       LOWER(TRIM(i.location)) AS place_key,
                       MAX(TRIM(i.location))   AS place,
                       d.code                  AS department_code,
                       MAX(i.reported_on)      AS used_at
                  FROM ims.incidents i
                  JOIN ims.users u       ON u.id = i.requestor_id
                  JOIN ims.departments d ON d.id = u.department_id
                 WHERE i.location IS NOT NULL
                   AND LENGTH(TRIM(i.location)) > 0
                 GROUP BY u.ticket_no, LOWER(TRIM(i.location)), d.code
               ) t
       ) r
 WHERE r.rn <= CASE WHEN r.ticket_no LIKE '4%' THEN 10 ELSE 1 END
   AND NOT EXISTS (SELECT 1 FROM ims.location_memory m WHERE m.ticket_no = r.ticket_no AND m.place_key = r.place_key);

COMMIT;

-- Rollback (the form then simply has no suggestions):
-- DROP TABLE ims.location_memory;
