-- sql/postgres/02_typeorm_copy_schema.sql
--
-- Creates a second schema `ims_v2` inside the same database using the Oracle-portable
-- snake_case schema (section 6 of docs/IMS_MODERNIZATION_PLAN.md), copies all live rows from `ims`
-- without modifying `ims`, sets up the role views/function, and grants access to `ims_app`.
-- Safe and idempotent when `ims_v2` does not exist yet (re-creatable by dropping `ims_v2` first).

BEGIN;

CREATE SCHEMA IF NOT EXISTS ims_v2;

CREATE TABLE IF NOT EXISTS ims_v2.departments (
  id      varchar(36)  PRIMARY KEY,
  code    integer      NOT NULL UNIQUE,
  name    varchar(255) NOT NULL,
  section varchar(120) NOT NULL DEFAULT 'N/A'
);

CREATE TABLE IF NOT EXISTS ims_v2.incident_types (
  id   varchar(36)  PRIMARY KEY,
  name varchar(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS ims_v2.users (
  id                  varchar(36)  PRIMARY KEY,
  role                varchar(40)  NOT NULL,
  name                varchar(255) NOT NULL,
  password            varchar(255) NOT NULL,
  ticket_no           varchar(32)  NOT NULL UNIQUE,
  ess_user_id         varchar(32)  UNIQUE,
  designation         varchar(255),
  contact_no          varchar(64),
  email_id            varchar(255),
  email_id_nic        varchar(255),
  sail_p_no           varchar(32)  UNIQUE,
  password_changed_at timestamp    NOT NULL,
  department_id       varchar(36)  REFERENCES ims_v2.departments(id) ON UPDATE CASCADE ON DELETE SET NULL,
  created_at          timestamp    NOT NULL,
  updated_at          timestamp    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_department_id ON ims_v2.users (department_id);

CREATE TABLE IF NOT EXISTS ims_v2.incidents (
  id                 varchar(36)   PRIMARY KEY,
  shift_date         timestamp     NOT NULL,
  job_title          varchar(255)  NOT NULL,
  description        text          NOT NULL,
  priority           varchar(20)   NOT NULL,
  status             varchar(40)   NOT NULL,
  location           varchar(255),
  ip_address         varchar(64),
  job_from           varchar(255),
  reported_on        timestamp     NOT NULL,
  is_type_locked     smallint,
  is_priority_locked smallint,
  original_type      varchar(120),
  original_priority  varchar(10),
  affected_ticket_no varchar(32),
  rating             integer,
  telecom_tasks      varchar(2000) NOT NULL DEFAULT '[]',
  assigned_team      varchar(40)   NOT NULL DEFAULT 'C&IT',
  etl_tasks          varchar(2000) NOT NULL DEFAULT '[]',
  incident_type_id   varchar(36)   NOT NULL REFERENCES ims_v2.incident_types(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  requestor_id       varchar(36)   NOT NULL REFERENCES ims_v2.users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  affected_user_id   varchar(36)   REFERENCES ims_v2.users(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_incidents_type_id ON ims_v2.incidents (incident_type_id);
CREATE INDEX IF NOT EXISTS idx_incidents_requestor_id ON ims_v2.incidents (requestor_id);
CREATE INDEX IF NOT EXISTS idx_incidents_affected_id ON ims_v2.incidents (affected_user_id);

CREATE TABLE IF NOT EXISTS ims_v2.audit_entries (
  id           varchar(36)  PRIMARY KEY,
  entry_at     timestamp    NOT NULL,
  author       varchar(255) NOT NULL,
  action       varchar(80)  NOT NULL,
  comment_text text         NOT NULL,
  rating       integer,
  is_edited    smallint     NOT NULL DEFAULT 0,
  edited_at    timestamp,
  incident_id  varchar(36)  NOT NULL REFERENCES ims_v2.incidents(id) ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_audit_incident_id ON ims_v2.audit_entries (incident_id);

CREATE TABLE IF NOT EXISTS ims_v2.vendor_accounts (
  id                  varchar(36)  PRIMARY KEY,
  login_id            varchar(64)  NOT NULL UNIQUE,
  display_name        varchar(120) NOT NULL,
  role                varchar(40)  NOT NULL CHECK (role IN ('network_amc', 'biometric_amc')),
  password_hash       varchar(255) NOT NULL,
  active              smallint     NOT NULL DEFAULT 1,
  password_changed_at timestamp    NOT NULL,
  created_at          timestamp    NOT NULL
);

CREATE TABLE IF NOT EXISTS ims_v2.gate_codes (
  id         varchar(36) PRIMARY KEY,
  code_hash  varchar(64) NOT NULL UNIQUE,
  ticket_no  varchar(32) NOT NULL,
  expires_at timestamp   NOT NULL,
  used_at    timestamp,
  ip         varchar(64),
  created_at timestamp   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gate_codes_expires_at ON ims_v2.gate_codes (expires_at);

CREATE TABLE IF NOT EXISTS ims_v2.raise_drafts (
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

CREATE INDEX IF NOT EXISTS idx_raise_drafts_expires_at ON ims_v2.raise_drafts (expires_at);

-- Copy existing data from `ims` into `ims_v2` (read-only on `ims`).
INSERT INTO ims_v2.departments (id, code, name, section)
SELECT id, code, name, section
  FROM ims.departments
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.incident_types (id, name)
SELECT id, name
  FROM ims.incident_types
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.users (
  id, role, name, password, ticket_no, ess_user_id, designation, contact_no,
  email_id, email_id_nic, sail_p_no, password_changed_at, department_id, created_at, updated_at
)
SELECT
  id, role, name, password, "ticketNo", "essUserId", designation, "contactNo",
  "emailId", "emailIdNic", "sailPNo", "passwordLastChanged", "departmentId", "createdAt", "updatedAt"
  FROM ims.users
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.incidents (
  id, shift_date, job_title, description, priority, status, location, ip_address, job_from,
  reported_on, is_type_locked, is_priority_locked, original_type, original_priority,
  affected_ticket_no, rating, telecom_tasks, assigned_team, etl_tasks,
  incident_type_id, requestor_id, affected_user_id
)
SELECT
  id,
  "shiftDate",
  "jobTitle",
  description,
  priority,
  status,
  location,
  "ipAddress",
  "jobFrom",
  "reportedOn",
  CASE WHEN "isTypeLocked" IS NULL THEN NULL WHEN "isTypeLocked" THEN 1 ELSE 0 END,
  CASE WHEN "isPriorityLocked" IS NULL THEN NULL WHEN "isPriorityLocked" THEN 1 ELSE 0 END,
  original_type,
  original_priority,
  "affectedTicketNo",
  rating,
  COALESCE(to_json("telecomTasks")::text, '[]'),
  "assignedTeam",
  COALESCE(to_json("etlTasks")::text, '[]'),
  "incidentTypeId",
  "requestorId",
  "affectedUserId"
  FROM ims.incidents
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.audit_entries (
  id, entry_at, author, action, comment_text, rating, is_edited, edited_at, incident_id
)
SELECT
  id,
  timestamp,
  author,
  action,
  comment,
  rating,
  CASE WHEN "isEdited" THEN 1 ELSE 0 END,
  "editedAt",
  "incidentId"
  FROM ims.audit_entries
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.vendor_accounts (
  id, login_id, display_name, role, password_hash, active, password_changed_at, created_at
)
SELECT
  id,
  login_id,
  display_name,
  role,
  password_hash,
  CASE WHEN active THEN 1 ELSE 0 END,
  password_changed_at AT TIME ZONE 'UTC',
  created_at AT TIME ZONE 'UTC'
  FROM ims.vendor_accounts
ON CONFLICT (id) DO NOTHING;

INSERT INTO ims_v2.gate_codes (
  id, code_hash, ticket_no, expires_at, used_at, ip, created_at
)
SELECT
  id,
  code_hash,
  ticket_no,
  expires_at AT TIME ZONE 'UTC',
  used_at AT TIME ZONE 'UTC',
  ip,
  created_at AT TIME ZONE 'UTC'
  FROM ims.gate_codes
ON CONFLICT (id) DO NOTHING;

-- Role lookup views and function inside ims_v2.
CREATE OR REPLACE VIEW ims_v2.v_cit_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM public."user" u
  JOIN public.departments d ON d.id = u."departmentId"
 WHERE d.code = 98500;

CREATE OR REPLACE VIEW ims_v2.v_cit_non_executives AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM public."user" u
  JOIN public.departments d ON d.id = u."departmentId"
 WHERE d.code = 98540;

CREATE OR REPLACE VIEW ims_v2.v_telecom_employees AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM public."user" u
  JOIN public.departments d ON d.id = u."departmentId"
 WHERE d.code = 10367;

CREATE OR REPLACE VIEW ims_v2.v_etl_employees AS
SELECT u.id AS intranet_user_id, u."ticketNo" AS ticket_no, u.name, d.code AS department_code, d.name AS department_name
  FROM public."user" u
  JOIN public.departments d ON d.id = u."departmentId"
 WHERE d.name ~~* 'ELECTRICAL TECHNICAL LAB%';

CREATE OR REPLACE FUNCTION ims_v2.employee_role(ticket text)
RETURNS text
LANGUAGE sql
STABLE
AS $function$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM ims_v2.v_cit_executives     WHERE ticket_no = ticket) THEN 'sys_admin'
    WHEN EXISTS (SELECT 1 FROM ims_v2.v_cit_non_executives WHERE ticket_no = ticket) THEN 'admin'
    WHEN EXISTS (SELECT 1 FROM ims_v2.v_telecom_employees  WHERE ticket_no = ticket) THEN 'telecom_user'
    WHEN EXISTS (SELECT 1 FROM ims_v2.v_etl_employees      WHERE ticket_no = ticket) THEN 'etl'
    ELSE 'standard'
  END
$function$;

-- Permissions for the narrow application login `ims_app`.
GRANT USAGE ON SCHEMA ims_v2 TO ims_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ims_v2 TO ims_app;
GRANT SELECT ON ims_v2.v_cit_executives, ims_v2.v_cit_non_executives, ims_v2.v_telecom_employees, ims_v2.v_etl_employees TO ims_app;
GRANT EXECUTE ON FUNCTION ims_v2.employee_role(text) TO ims_app;

COMMIT;
