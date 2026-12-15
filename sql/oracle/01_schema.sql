-- sql/oracle/01_schema.sql
--
-- Oracle-compatible DDL corresponding to lib/db/entities.ts (section 6 of docs/IMS_MODERNIZATION_PLAN.md).
-- Every identifier is short snake_case (at most 30 characters); booleans are NUMBER(1),
-- lists are JSON text in VARCHAR2(2000), IDs are app-generated VARCHAR2(36),
-- and Oracle reserved words (`timestamp`, `comment`) are avoided (`entry_at`, `comment_text`).

CREATE TABLE departments (
  id      VARCHAR2(36)  PRIMARY KEY,
  code    NUMBER(10)    NOT NULL UNIQUE,
  name    VARCHAR2(255) NOT NULL,
  section VARCHAR2(120) DEFAULT 'N/A' NOT NULL
);

CREATE TABLE incident_types (
  id   VARCHAR2(36)  PRIMARY KEY,
  name VARCHAR2(120) NOT NULL UNIQUE
);

CREATE TABLE users (
  id                  VARCHAR2(36)  PRIMARY KEY,
  role                VARCHAR2(40)  NOT NULL,
  name                VARCHAR2(255) NOT NULL,
  password            VARCHAR2(255) NOT NULL,
  ticket_no           VARCHAR2(32)  NOT NULL UNIQUE,
  ess_user_id         VARCHAR2(32)  UNIQUE,
  designation         VARCHAR2(255),
  contact_no          VARCHAR2(64),
  email_id            VARCHAR2(255),
  email_id_nic        VARCHAR2(255),
  sail_p_no           VARCHAR2(32)  UNIQUE,
  password_changed_at TIMESTAMP     NOT NULL,
  department_id       VARCHAR2(36)  REFERENCES departments(id) ON DELETE SET NULL,
  created_at          TIMESTAMP     NOT NULL,
  updated_at          TIMESTAMP     NOT NULL
);

CREATE INDEX idx_users_department_id ON users (department_id);

CREATE TABLE incidents (
  id                 VARCHAR2(36)   PRIMARY KEY,
  shift_date         TIMESTAMP      NOT NULL,
  job_title          VARCHAR2(255)  NOT NULL,
  description        CLOB           NOT NULL,
  priority           VARCHAR2(20)   NOT NULL,
  status             VARCHAR2(40)   NOT NULL,
  location           VARCHAR2(255),
  ip_address         VARCHAR2(64),
  job_from           VARCHAR2(255),
  reported_on        TIMESTAMP      NOT NULL,
  is_type_locked     NUMBER(1),
  is_priority_locked NUMBER(1),
  original_type      VARCHAR2(120),
  original_priority  VARCHAR2(10),
  affected_ticket_no VARCHAR2(32),
  rating             NUMBER(10),
  telecom_tasks      VARCHAR2(2000) DEFAULT '[]' NOT NULL,
  assigned_team      VARCHAR2(40)   DEFAULT 'C&IT' NOT NULL,
  etl_tasks          VARCHAR2(2000) DEFAULT '[]' NOT NULL,
  incident_type_id   VARCHAR2(36)   NOT NULL REFERENCES incident_types(id),
  requestor_id       VARCHAR2(36)   NOT NULL REFERENCES users(id),
  affected_user_id   VARCHAR2(36)   REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_incidents_type_id ON incidents (incident_type_id);
CREATE INDEX idx_incidents_requestor_id ON incidents (requestor_id);
CREATE INDEX idx_incidents_affected_id ON incidents (affected_user_id);

CREATE TABLE audit_entries (
  id           VARCHAR2(36)  PRIMARY KEY,
  entry_at     TIMESTAMP     NOT NULL,
  author       VARCHAR2(255) NOT NULL,
  action       VARCHAR2(80)  NOT NULL,
  comment_text CLOB          NOT NULL,
  rating       NUMBER(10),
  is_edited    NUMBER(1)     DEFAULT 0 NOT NULL,
  edited_at    TIMESTAMP,
  incident_id  VARCHAR2(36)  NOT NULL REFERENCES incidents(id)
);

CREATE INDEX idx_audit_incident_id ON audit_entries (incident_id);

CREATE TABLE vendor_accounts (
  id                  VARCHAR2(36)  PRIMARY KEY,
  login_id            VARCHAR2(64)  NOT NULL UNIQUE,
  display_name        VARCHAR2(120) NOT NULL,
  role                VARCHAR2(40)  NOT NULL CHECK (role IN ('network_amc', 'biometric_amc')),
  password_hash       VARCHAR2(255) NOT NULL,
  active              NUMBER(1)     DEFAULT 1 NOT NULL,
  password_changed_at TIMESTAMP     NOT NULL,
  created_at          TIMESTAMP     NOT NULL
);

CREATE TABLE gate_codes (
  id         VARCHAR2(36) PRIMARY KEY,
  code_hash  VARCHAR2(64) NOT NULL UNIQUE,
  ticket_no  VARCHAR2(32) NOT NULL,
  expires_at TIMESTAMP    NOT NULL,
  used_at    TIMESTAMP,
  ip         VARCHAR2(64),
  created_at TIMESTAMP    NOT NULL
);

CREATE INDEX idx_gate_codes_expires_at ON gate_codes (expires_at);

CREATE TABLE raise_drafts (
  id                 VARCHAR2(36)  PRIMARY KEY,
  user_id            VARCHAR2(36)  NOT NULL UNIQUE,
  ticket_no          VARCHAR2(32)  NOT NULL,
  payload_json       CLOB          NOT NULL,
  last_anchor        VARCHAR2(120),
  restart_jti        VARCHAR2(64),
  restart_expires_at TIMESTAMP,
  expires_at         TIMESTAMP     NOT NULL,
  updated_at         TIMESTAMP     NOT NULL,
  created_at         TIMESTAMP     NOT NULL
);

CREATE INDEX idx_raise_drafts_expires_at ON raise_drafts (expires_at);
