// lib/incident-repo.ts
//
// The single database-agnostic entry point for incident repository functions (section 5, Phase 2).
// Backed by TypeORM (lib/incident-repo-typeorm.ts).

export {
  getAllIncidents,
  createIncident,
  findRecentDuplicate,
  getIncidentById,
  getIncidentOwners,
  withDesignations,
  updateIncident,
  editAuditComment,
  withdrawReport,
  getAllIncidentTypes,
  getAllDepartments,
  getTelecomIncidents,
  getEtlIncidents,
  getNetworkAMCIncidents,
  getAdminDashboardIncidents,
} from "./incident-repo-typeorm";
