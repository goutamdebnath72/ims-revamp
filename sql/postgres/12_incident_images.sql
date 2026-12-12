-- sql/postgres/12_incident_images.sql
--
-- The optional pictures a person attaches when raising an incident (a photo of the screen, of an error message), for the administrator and the super administrator (lib/incident-images.ts, lib/incidentImageRepo.ts, app/api/incidents/[id]/images).
-- One row per picture. Up to 3 per incident; each is a JPEG of at most 1.5 MB, kept as base64 text in data_b64 (about a third larger than the file), which is plain text and so works unchanged on Oracle (a CLOB).
-- Run once, by hand, as the schema owner, on the live schema `ims`. Safe to run twice. Until it is run, the Raise page still works: the pictures simply cannot be saved (the person is told) and incident pages show none.
-- On Oracle: drop the `ims.` prefix and the IF NOT EXISTS, and use varchar2 / number / clob / timestamp.

BEGIN;

CREATE TABLE IF NOT EXISTS ims.incident_images (
  id          varchar(36)  PRIMARY KEY,
  incident_id varchar(36)  NOT NULL REFERENCES ims.incidents (id) ON DELETE CASCADE,
  file_name   varchar(100) NOT NULL,
  mime_type   varchar(30)  NOT NULL,
  width_px    integer      NOT NULL,
  height_px   integer      NOT NULL,
  byte_size   integer      NOT NULL,
  data_b64    text         NOT NULL,
  created_at  timestamp    NOT NULL,
  CONSTRAINT chk_incident_images_size CHECK (byte_size > 0 AND byte_size <= 1500000)
);

CREATE INDEX IF NOT EXISTS idx_incident_images_inc ON ims.incident_images (incident_id, created_at);

GRANT SELECT, INSERT ON ims.incident_images TO ims_app;

COMMIT;

-- Rollback (the pictures are then simply gone; incidents are untouched):
-- DROP TABLE ims.incident_images;
