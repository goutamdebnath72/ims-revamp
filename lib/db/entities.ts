// lib/db/entities.ts
//
// TypeORM EntitySchema definitions for IMS, designed to be portable between Postgres and Oracle (section 6 of docs/IMS_MODERNIZATION_PLAN.md):
// - Every table, column, and index identifier is short snake_case (at most 30 characters).
// - No database-generated IDs (the application creates 36-char IDs via newId()).
// - No boolean columns (stored as smallint 0/1 with transformers).
// - No array or jsonb columns (lists stored as JSON text).
// - Dates converted via the shared Luxon UTC transformer.
// - Avoids Oracle reserved column names (`entry_at` instead of `timestamp`, `comment_text` instead of `comment`).

import { EntitySchema } from "typeorm";
import {
  jsonTextArrayTransformer,
  nullableSmallintBoolTransformer,
  smallintBoolTransformer,
  utcDateTransformer,
} from "./transformers";

export interface DepartmentRow {
  id: string;
  code: number;
  name: string;
  section: string;
  users?: UserRow[];
}

export interface IncidentTypeRow {
  id: string;
  name: string;
  incidents?: IncidentRow[];
}

export interface UserRow {
  id: string;
  role: string;
  name: string;
  password: string;
  ticketNo: string;
  essUserId: string | null;
  designation: string | null;
  contactNo: string | null;
  emailId: string | null;
  emailIdNic: string | null;
  sailPNo: string | null;
  passwordLastChanged: Date;
  departmentId: string | null;
  department?: DepartmentRow | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditEntryRow {
  id: string;
  timestamp: Date;
  author: string;
  action: string;
  comment: string;
  rating: number | null;
  isEdited: boolean;
  editedAt: Date | null;
  incidentId: string;
  incident?: IncidentRow;
}

export interface IncidentRow {
  id: string;
  shiftDate: Date;
  jobTitle: string;
  description: string;
  priority: string;
  status: string;
  location: string | null;
  ipAddress: string | null;
  jobFrom: string | null;
  /** The contact number typed for this incident, and an executive's confirmed-working PAX of the affected area (sql/postgres/10_incident_contact_and_area_pax.sql). */
  contactNo: string | null;
  areaPax: string | null;
  reportedOn: Date;
  isTypeLocked: boolean | null;
  isPriorityLocked: boolean | null;
  originalType: string | null;
  originalPriority: string | null;
  affectedTicketNo: string | null;
  rating: number | null;
  telecomTasks: string[];
  assignedTeam: string;
  etlTasks: string[];
  incidentTypeId: string;
  requestorId: string;
  affectedUserId: string | null;
  incidentType?: IncidentTypeRow;
  requestor?: UserRow;
  affectedUser?: UserRow | null;
  auditTrail?: AuditEntryRow[];
}

export interface VendorAccountRow {
  id: string;
  loginId: string;
  displayName: string;
  role: string;
  passwordHash: string;
  active: boolean;
  passwordChangedAt: Date;
  createdAt: Date;
}

export interface GateCodeRow {
  id: string;
  codeHash: string;
  ticketNo: string;
  expiresAt: Date;
  usedAt: Date | null;
  ip: string | null;
  createdAt: Date;
}

export interface RaiseDraftRow {
  id: string;
  userId: string;
  ticketNo: string;
  payloadJson: string;
  lastAnchor: string | null;
  restartJti: string | null;
  restartExpiresAt: Date | null;
  expiresAt: Date;
  updatedAt: Date;
  createdAt: Date;
}

/** One remembered place of one person (sql/postgres/07_location_memory.sql; rules in lib/raise-location.ts). */
export interface LocationMemoryRow {
  ticketNo: string;
  placeKey: string;
  place: string;
  departmentCode: number;
  usedAt: Date;
}

/** One sighting of a PAX at one location of one department, on one day (sql/postgres/08_location_pax.sql; rules in lib/raise-pax.ts). No person is kept. */
export interface LocationPaxRow {
  departmentCode: number;
  locationKey: string;
  location: string;
  paxNo: string;
  seenOn: string;
}

/** One card of the PAX directory check that an admin deleted (sql/postgres/24_pax_card_dismissed.sql; rules in lib/pax-dismiss.ts). It only hides the card: the sightings (LocationPaxRow) are not touched. */
export interface PaxCardDismissedRow {
  departmentCode: number;
  placeKey: string;
  paxNo: string;
  place: string;
  cardKind: string;
  dismissedAt: Date;
  dismissedByTicket: string;
  dismissedByName: string | null;
}

/** One optional picture attached to an incident when it was raised (sql/postgres/12_incident_images.sql; rules in lib/incident-images.ts). The picture is kept as base64 text, so the same table works on Postgres and on Oracle (a CLOB). */
export interface IncidentImageRow {
  id: string;
  incidentId: string;
  fileName: string;
  mimeType: string;
  width: number;
  height: number;
  byteSize: number;
  dataB64: string;
  createdAt: Date;
}

export interface ImsEntityBundle {
  Department: EntitySchema<DepartmentRow>;
  IncidentType: EntitySchema<IncidentTypeRow>;
  User: EntitySchema<UserRow>;
  AuditEntry: EntitySchema<AuditEntryRow>;
  Incident: EntitySchema<IncidentRow>;
  VendorAccount: EntitySchema<VendorAccountRow>;
  GateCode: EntitySchema<GateCodeRow>;
  RaiseDraft: EntitySchema<RaiseDraftRow>;
  LocationMemory: EntitySchema<LocationMemoryRow>;
  LocationPax: EntitySchema<LocationPaxRow>;
  PaxCardDismissed: EntitySchema<PaxCardDismissedRow>;
  IncidentImage: EntitySchema<IncidentImageRow>;
  all: EntitySchema<unknown>[];
}

/** Builds all IMS EntitySchemas, optionally scoping them to a Postgres schema (e.g. "ims" or "ims_v2"). */
export function createEntities(schema?: string): ImsEntityBundle {
  const Department = new EntitySchema<DepartmentRow>({
    name: "Department",
    tableName: "departments",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      code: { type: "integer", unique: true },
      name: { type: "varchar", length: 255 },
      section: { type: "varchar", length: 120, default: "N/A" },
    },
    relations: {
      users: {
        type: "one-to-many",
        target: "User",
        inverseSide: "department",
      },
    },
  });

  const IncidentType = new EntitySchema<IncidentTypeRow>({
    name: "IncidentType",
    tableName: "incident_types",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      name: { type: "varchar", length: 120, unique: true },
    },
    relations: {
      incidents: {
        type: "one-to-many",
        target: "Incident",
        inverseSide: "incidentType",
      },
    },
  });

  const User = new EntitySchema<UserRow>({
    name: "User",
    tableName: "users",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      role: { type: "varchar", length: 40 },
      name: { type: "varchar", length: 255 },
      // never read back with a person (the incident lists load whole rows); only written when a record is created
      password: { type: "varchar", length: 255, select: false },
      ticketNo: { name: "ticket_no", type: "varchar", length: 32, unique: true },
      essUserId: { name: "ess_user_id", type: "varchar", length: 32, nullable: true, unique: true },
      designation: { type: "varchar", length: 255, nullable: true },
      contactNo: { name: "contact_no", type: "varchar", length: 64, nullable: true },
      emailId: { name: "email_id", type: "varchar", length: 255, nullable: true },
      emailIdNic: { name: "email_id_nic", type: "varchar", length: 255, nullable: true },
      sailPNo: { name: "sail_p_no", type: "varchar", length: 32, nullable: true, unique: true },
      passwordLastChanged: {
        name: "password_changed_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      departmentId: { name: "department_id", type: "varchar", length: 36, nullable: true },
      createdAt: {
        name: "created_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      updatedAt: {
        name: "updated_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
    },
    indices: [{ name: "idx_users_department_id", columns: ["departmentId"] }],
    relations: {
      department: {
        type: "many-to-one",
        target: "Department",
        joinColumn: { name: "department_id" },
        inverseSide: "users",
        nullable: true,
        onDelete: "SET NULL",
      },
    },
  });

  const AuditEntry = new EntitySchema<AuditEntryRow>({
    name: "AuditEntry",
    tableName: "audit_entries",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      timestamp: {
        name: "entry_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      author: { type: "varchar", length: 255 },
      action: { type: "varchar", length: 80 },
      comment: { name: "comment_text", type: "text" },
      rating: { type: "integer", nullable: true },
      isEdited: {
        name: "is_edited",
        type: "smallint",
        default: 0,
        transformer: smallintBoolTransformer,
      },
      editedAt: {
        name: "edited_at",
        type: "timestamp",
        nullable: true,
        transformer: utcDateTransformer,
      },
      incidentId: { name: "incident_id", type: "varchar", length: 36 },
    },
    indices: [{ name: "idx_audit_incident_id", columns: ["incidentId"] }],
    relations: {
      incident: {
        type: "many-to-one",
        target: "Incident",
        joinColumn: { name: "incident_id" },
        inverseSide: "auditTrail",
        onDelete: "RESTRICT",
      },
    },
  });

  const Incident = new EntitySchema<IncidentRow>({
    name: "Incident",
    tableName: "incidents",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      shiftDate: {
        name: "shift_date",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      jobTitle: { name: "job_title", type: "varchar", length: 255 },
      description: { type: "text" },
      priority: { type: "varchar", length: 20 },
      status: { type: "varchar", length: 40 },
      location: { type: "varchar", length: 255, nullable: true },
      ipAddress: { name: "ip_address", type: "varchar", length: 64, nullable: true },
      jobFrom: { name: "job_from", type: "varchar", length: 255, nullable: true },
      contactNo: { name: "contact_no", type: "varchar", length: 20, nullable: true },
      areaPax: { name: "area_pax", type: "varchar", length: 5, nullable: true },
      reportedOn: {
        name: "reported_on",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      isTypeLocked: {
        name: "is_type_locked",
        type: "smallint",
        nullable: true,
        transformer: nullableSmallintBoolTransformer,
      },
      isPriorityLocked: {
        name: "is_priority_locked",
        type: "smallint",
        nullable: true,
        transformer: nullableSmallintBoolTransformer,
      },
      originalType: { name: "original_type", type: "varchar", length: 120, nullable: true },
      originalPriority: { name: "original_priority", type: "varchar", length: 10, nullable: true },
      affectedTicketNo: { name: "affected_ticket_no", type: "varchar", length: 32, nullable: true },
      rating: { type: "integer", nullable: true },
      telecomTasks: {
        name: "telecom_tasks",
        type: "varchar",
        length: 2000,
        default: "[]",
        transformer: jsonTextArrayTransformer,
      },
      assignedTeam: { name: "assigned_team", type: "varchar", length: 40, default: "C&IT" },
      etlTasks: {
        name: "etl_tasks",
        type: "varchar",
        length: 2000,
        default: "[]",
        transformer: jsonTextArrayTransformer,
      },
      incidentTypeId: { name: "incident_type_id", type: "varchar", length: 36 },
      requestorId: { name: "requestor_id", type: "varchar", length: 36 },
      affectedUserId: { name: "affected_user_id", type: "varchar", length: 36, nullable: true },
    },
    indices: [
      { name: "idx_incidents_type_id", columns: ["incidentTypeId"] },
      { name: "idx_incidents_requestor_id", columns: ["requestorId"] },
      { name: "idx_incidents_affected_id", columns: ["affectedUserId"] },
      { name: "idx_incidents_aff_ticket", columns: ["affectedTicketNo"] },
      { name: "idx_incidents_reported_on", columns: ["reportedOn"] },
    ],
    relations: {
      incidentType: {
        type: "many-to-one",
        target: "IncidentType",
        joinColumn: { name: "incident_type_id" },
        inverseSide: "incidents",
        onDelete: "RESTRICT",
      },
      requestor: {
        type: "many-to-one",
        target: "User",
        joinColumn: { name: "requestor_id" },
        onDelete: "RESTRICT",
      },
      affectedUser: {
        type: "many-to-one",
        target: "User",
        joinColumn: { name: "affected_user_id" },
        nullable: true,
        onDelete: "SET NULL",
      },
      auditTrail: {
        type: "one-to-many",
        target: "AuditEntry",
        inverseSide: "incident",
      },
    },
  });

  const VendorAccount = new EntitySchema<VendorAccountRow>({
    name: "VendorAccount",
    tableName: "vendor_accounts",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      loginId: { name: "login_id", type: "varchar", length: 64, unique: true },
      displayName: { name: "display_name", type: "varchar", length: 120 },
      role: { type: "varchar", length: 40 },
      passwordHash: { name: "password_hash", type: "varchar", length: 255 },
      active: {
        type: "smallint",
        default: 1,
        transformer: smallintBoolTransformer,
      },
      passwordChangedAt: {
        name: "password_changed_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      createdAt: {
        name: "created_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
    },
  });

  const GateCode = new EntitySchema<GateCodeRow>({
    name: "GateCode",
    tableName: "gate_codes",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      codeHash: { name: "code_hash", type: "varchar", length: 64, unique: true },
      ticketNo: { name: "ticket_no", type: "varchar", length: 32 },
      expiresAt: {
        name: "expires_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      usedAt: {
        name: "used_at",
        type: "timestamp",
        nullable: true,
        transformer: utcDateTransformer,
      },
      ip: { type: "varchar", length: 64, nullable: true },
      createdAt: {
        name: "created_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
    },
    indices: [{ name: "idx_gate_codes_expires_at", columns: ["expiresAt"] }],
  });

  const RaiseDraft = new EntitySchema<RaiseDraftRow>({
    name: "RaiseDraft",
    tableName: "raise_drafts",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      userId: { name: "user_id", type: "varchar", length: 36, unique: true },
      ticketNo: { name: "ticket_no", type: "varchar", length: 32 },
      payloadJson: { name: "payload_json", type: "text" },
      lastAnchor: { name: "last_anchor", type: "varchar", length: 120, nullable: true },
      restartJti: { name: "restart_jti", type: "varchar", length: 64, nullable: true },
      restartExpiresAt: {
        name: "restart_expires_at",
        type: "timestamp",
        nullable: true,
        transformer: utcDateTransformer,
      },
      expiresAt: {
        name: "expires_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      updatedAt: {
        name: "updated_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
      createdAt: {
        name: "created_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
    },
    indices: [{ name: "idx_raise_drafts_expires_at", columns: ["expiresAt"] }],
  });

  const LocationMemory = new EntitySchema<LocationMemoryRow>({
    name: "LocationMemory",
    tableName: "location_memory",
    ...(schema ? { schema } : {}),
    columns: {
      ticketNo: { name: "ticket_no", type: "varchar", length: 32, primary: true },
      placeKey: { name: "place_key", type: "varchar", length: 255, primary: true },
      place: { type: "varchar", length: 255 },
      departmentCode: { name: "department_code", type: "integer" },
      usedAt: { name: "used_at", type: "timestamp", transformer: utcDateTransformer },
    },
  });

  const LocationPax = new EntitySchema<LocationPaxRow>({
    name: "LocationPax",
    tableName: "location_pax",
    ...(schema ? { schema } : {}),
    columns: {
      departmentCode: { name: "department_code", type: "integer", primary: true },
      locationKey: { name: "location_key", type: "varchar", length: 255, primary: true },
      location: { type: "varchar", length: 255 },
      paxNo: { name: "pax_no", type: "varchar", length: 5, primary: true },
      seenOn: { name: "seen_on", type: "varchar", length: 10, primary: true },
    },
  });

  const PaxCardDismissed = new EntitySchema<PaxCardDismissedRow>({
    name: "PaxCardDismissed",
    tableName: "pax_card_dismissed",
    ...(schema ? { schema } : {}),
    columns: {
      departmentCode: { name: "department_code", type: "integer", primary: true },
      placeKey: { name: "place_key", type: "varchar", length: 255, primary: true },
      paxNo: { name: "pax_no", type: "varchar", length: 5, primary: true },
      place: { type: "varchar", length: 255 },
      cardKind: { name: "card_kind", type: "varchar", length: 20 },
      dismissedAt: { name: "dismissed_at", type: "timestamp", transformer: utcDateTransformer },
      dismissedByTicket: { name: "dismissed_by_ticket", type: "varchar", length: 20 },
      dismissedByName: { name: "dismissed_by_name", type: "varchar", length: 100, nullable: true },
    },
  });

  const IncidentImage = new EntitySchema<IncidentImageRow>({
    name: "IncidentImage",
    tableName: "incident_images",
    ...(schema ? { schema } : {}),
    columns: {
      id: { type: "varchar", length: 36, primary: true },
      incidentId: { name: "incident_id", type: "varchar", length: 36 },
      fileName: { name: "file_name", type: "varchar", length: 100 },
      mimeType: { name: "mime_type", type: "varchar", length: 30 },
      width: { name: "width_px", type: "integer" },
      height: { name: "height_px", type: "integer" },
      byteSize: { name: "byte_size", type: "integer" },
      dataB64: { name: "data_b64", type: "text" },
      createdAt: {
        name: "created_at",
        type: "timestamp",
        transformer: utcDateTransformer,
      },
    },
    indices: [{ name: "idx_incident_images_inc", columns: ["incidentId"] }],
  });

  return {
    Department,
    IncidentType,
    User,
    AuditEntry,
    Incident,
    VendorAccount,
    GateCode,
    RaiseDraft,
    LocationMemory,
    LocationPax,
    PaxCardDismissed,
    IncidentImage,
    all: [Department, IncidentType, User, AuditEntry, Incident, VendorAccount, GateCode, RaiseDraft, LocationMemory, LocationPax, PaxCardDismissed, IncidentImage],
  };
}
