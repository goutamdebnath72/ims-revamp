// lib/types.ts
// Shared TypeScript domain interfaces for IMS frontend, API routes, and contexts.

export interface DepartmentDTO {
  id: string;
  code: number;
  name: string;
  section?: string;
}

export interface IncidentTypeDTO {
  id: string;
  name: string;
}

export interface UserSummaryDTO {
  id: string;
  role: string;
  name: string;
  ticketNo: string;
  essUserId?: string | null;
  designation?: string | null;
  contactNo?: string | null;
  emailId?: string | null;
  emailIdNic?: string | null;
  sailPNo?: string | null;
  passwordLastChanged?: string | Date | null;
  departmentId?: string | null;
  department?: DepartmentDTO | null;
}

export interface AuditEntryDTO {
  id: string;
  timestamp: string | Date;
  author: string;
  authorRole?: string | null;
  /** the author's designation as the database has it today, when the author is a person of the directory (lib/live-designation.ts) */
  authorDesignation?: string | null;
  action: string;
  comment: string;
  rating?: number | null;
  isEdited: boolean;
  editedAt?: string | Date | null;
  incidentId: string;
}

export interface IncidentDTO {
  id: string;
  shiftDate: string | Date;
  jobTitle: string;
  description: string;
  priority: string;
  status: string;
  location?: string | null;
  ipAddress?: string | null;
  jobFrom?: string | null;
  contactNo?: string | null;
  areaPax?: string | null;
  reportedOn: string | Date;
  isTypeLocked?: boolean | null;
  isPriorityLocked?: boolean | null;
  originalType?: string | null;
  originalPriority?: string | null;
  affectedTicketNo?: string | null;
  rating?: number | null;
  telecomTasks?: string[];
  assignedTeam: string;
  etlTasks?: string[];
  incidentTypeId: string;
  requestorId: string;
  affectedUserId?: string | null;
  incidentType?: IncidentTypeDTO | null;
  requestor?: UserSummaryDTO | null;
  affectedUser?: UserSummaryDTO | null;
  auditTrail?: AuditEntryDTO[];
  /** in the incident list only (lib/incident-handlers.ts): who took the call (first admin or super-admin) and who from the support side commented last */
  receivedBy?: string | null;
  lastCommentBy?: string | null;
  /** their designations as the database has them today (lib/live-designation.ts), shown next to the names by dsp-shared/designation (src/designation.ts) */
  receivedByDesignation?: string | null;
  lastCommentByDesignation?: string | null;
}

export interface IncidentListResponse {
  incidents: IncidentDTO[];
  currentPage: number;
  totalPages: number;
  totalIncidents: number;
}

export interface SessionUserLike {
  id?: string;
  role?: string;
  name?: string | null;
  ticketNo?: string;
  emailSail?: string | null;
  emailNic?: string | null;
  sailPNo?: string | null;
  departmentCode?: number | null;
  loginShift?: string;
  designation?: string | null;
  department?: string | null;
  mobileNo?: string | null;
}
