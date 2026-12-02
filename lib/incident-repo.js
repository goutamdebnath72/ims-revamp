// lib/incident-repo.js
//
// The one place the application takes its incident data functions from. It used to choose between three back ends (Prisma, Vercel KV and a local JSON file) with a switch; the KV and local ones are gone (2026-12-02), so this now simply hands on the Prisma
// repository. It stays as its own file on purpose: it is the "plug" where the data layer of phase 2 of IMS_MODERNIZATION_PLAN.md (and later the office's database) is swapped without touching a route.
export {
  getAllIncidents,
  createIncident,
  getIncidentById,
  updateIncident,
  getAllIncidentTypes,
  getAllDepartments,
  editAuditComment,
} from "./incident-repo-prisma.js";
