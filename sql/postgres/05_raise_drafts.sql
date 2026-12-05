-- sql/postgres/05_raise_drafts.sql
--
-- The table behind the /raise auto-save and the single-use "PC Restart Pass" (lib/raiseDraftRepo.ts, app/api/raise-draft).
-- One row per person (user_id is unique); a draft lives 4 hours (expires_at), a restart pass 20 minutes (restart_expires_at).
-- Run once, by hand, as the schema owner, on the live schema `ims` (like the other numbered files). It is safe to run twice.
-- The application only READS the catalogue to see that the table exists (lib/db/postgres/draftStore.ts); it creates it itself only when the login is allowed to, so running this file first is the supported way.

BEGIN;

CREATE TABLE IF NOT EXISTS ims.raise_drafts (
  id                 varchar(36) PRIMARY KEY,
  user_id            varchar(36) NOT NULL UNIQUE,
  ticket_no          varchar(32) NOT NULL,
  payload_json       text        NOT NULL,
  last_anchor        varchar(120),
  restart_jti        varchar(64),
  restart_expires_at timestamp,
  expires_at         timestamp   NOT NULL,
  updated_at         timestamp   NOT NULL,
  created_at         timestamp   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_raise_drafts_expires_at ON ims.raise_drafts (expires_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON ims.raise_drafts TO ims_app;

COMMIT;

-- Rollback (the feature then simply has no saved drafts):
-- DROP TABLE ims.raise_drafts;
