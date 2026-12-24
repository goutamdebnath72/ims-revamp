-- sql/postgres/24_pax_card_dismissed.sql
--
-- DELETING A CARD ON THE "PAX DIRECTORY CHECK" PAGE (my request, 2026-12-24). Every IMS admin and system admin may delete a card. Deleting a card DELETES NOTHING ELSE: this table only remembers "do not show this card again",
-- so the sightings (ims.location_pax) stay exactly as they are. They are not mine to remove: the Raise form offers a PAX from them after two different days, and the intranet's omnibar answers PAX questions with them.
-- One line = one card: this department, this place (place_key = the same key as in ims.location_pax), this PAX. It also keeps who deleted it, when, and what the card said, so a card deleted by mistake can be brought back (the rollback below).
-- LOCKED like ims.location_pax: the application login (ims_app) gets SELECT and INSERT only. To bring a card back, the schema owner deletes its line here.
-- Run once, by hand, as the schema owner (postgres), on the live schema `ims`. Safe to run twice. Until it is run, the page works as before and the delete button answers that the table is missing.
-- Plain SQL, so it runs unchanged on Oracle (drop the `ims.` prefix; use varchar2 for varchar).

BEGIN;

CREATE TABLE IF NOT EXISTS ims.pax_card_dismissed (
  department_code     integer      NOT NULL,
  place_key           varchar(255) NOT NULL,
  pax_no              varchar(5)   NOT NULL,
  place               varchar(255) NOT NULL,
  card_kind           varchar(20)  NOT NULL,
  dismissed_at        timestamp    NOT NULL,
  dismissed_by_ticket varchar(20)  NOT NULL,
  dismissed_by_name   varchar(100),
  PRIMARY KEY (department_code, place_key, pax_no)
);

GRANT SELECT, INSERT ON ims.pax_card_dismissed TO ims_app;

COMMIT;

-- Check (read-only): the table is there and empty.
SELECT count(*) AS deleted_cards FROM ims.pax_card_dismissed;

-- Bring one card back (example):
-- DELETE FROM ims.pax_card_dismissed WHERE department_code = 123 AND place_key = 'dsp hospital' AND pax_no = '45025';
-- Rollback of the whole feature (every deleted card shows again):
-- DROP TABLE ims.pax_card_dismissed;
