// lib/role-dashboards.ts
// THE FOUR TEAM DASHBOARDS AS DATA (Telecom, ETL, Network AMC, Biometric AMC). They were four copies of one screen that differed only in which statuses they count, what the cards are called and which incidents they look at. Here each is a small description (RoleDashboardSpec), and one function turns a description and the incidents into the cards and charts the page draws. A new team = one more description, no new screen.
// Pure (no React), tested by role-dashboards.test.ts.
import { isBamsTypeName } from "./bams-type";
import { INCIDENT_PRIORITY, INCIDENT_STATUS, USER_ROLES } from "./constants";

export type RoleDashboardKey = "telecom" | "etl" | "network" | "biometric";

/** The colours the cards know (components/GenericDashboard.tsx). */
export type CardColor = "warning" | "info" | "success" | "default";

export interface RoleCardSpec {
  /** the card's title */
  title: string;
  /** one status the card counts, and the status the search page opens on when the card is clicked */
  status: string;
  color: CardColor;
  /** the bar's label for this status (short) */
  bar: string;
}

export interface RoleDashboardSpec {
  title: string;
  /** one line under the title: whose incidents these are */
  scope: string;
  cards: RoleCardSpec[];
  /** the "still to be done" statuses: the priority ring counts the incidents in these */
  openStatuses: string[];
  /** only the incidents whose type name passes this, when the team's view is one type of incident */
  onlyType?: (typeName?: string | null) => boolean;
}

export const ROLE_DASHBOARDS: Record<RoleDashboardKey, RoleDashboardSpec> = {
  telecom: {
    title: "Telecom Department Dashboard",
    scope: "Incidents referred to the Telecom team",
    cards: [
      { title: "Pending Action", status: INCIDENT_STATUS.PENDING_TELECOM_ACTION, color: "warning", bar: "Pending" },
      { title: "Resolved Incidents", status: INCIDENT_STATUS.RESOLVED, color: "success", bar: "Resolved" },
      { title: "Closed", status: INCIDENT_STATUS.CLOSED, color: "default", bar: "Closed" },
    ],
    openStatuses: [INCIDENT_STATUS.PENDING_TELECOM_ACTION],
  },
  etl: {
    title: "ETL Department Dashboard",
    scope: "Incidents referred to the ETL team",
    cards: [
      { title: "Pending Action", status: INCIDENT_STATUS.PENDING_ETL, color: "warning", bar: "Pending" },
      { title: "Resolved Incidents", status: INCIDENT_STATUS.RESOLVED, color: "success", bar: "Resolved" },
      { title: "Closed", status: INCIDENT_STATUS.CLOSED, color: "default", bar: "Closed" },
    ],
    openStatuses: [INCIDENT_STATUS.PENDING_ETL],
  },
  network: {
    title: "Network Incidents Dashboard",
    scope: "Network incidents assigned to the Network AMC team",
    cards: [
      { title: "Assigned (Processed)", status: INCIDENT_STATUS.PROCESSED, color: "info", bar: "Processed" },
      { title: "Pending Telecom Action", status: INCIDENT_STATUS.PENDING_TELECOM_ACTION, color: "warning", bar: "Pending" },
      { title: "Resolved Incidents", status: INCIDENT_STATUS.RESOLVED, color: "success", bar: "Resolved" },
      { title: "Closed", status: INCIDENT_STATUS.CLOSED, color: "default", bar: "Closed" },
    ],
    openStatuses: [INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.PENDING_TELECOM_ACTION],
  },
  biometric: {
    title: "Biometric Incidents Dashboard",
    scope: "Biometric incidents assigned to the Biometric AMC team",
    cards: [
      { title: "Assigned (Processed)", status: INCIDENT_STATUS.PROCESSED, color: "info", bar: "Processed" },
      { title: "Resolved Incidents", status: INCIDENT_STATUS.RESOLVED, color: "success", bar: "Resolved" },
      { title: "Closed", status: INCIDENT_STATUS.CLOSED, color: "default", bar: "Closed" },
    ],
    openStatuses: [INCIDENT_STATUS.PROCESSED],
    onlyType: isBamsTypeName,
  },
};

/** Which team dashboard a role gets (null: the role has another kind of dashboard). */
export function roleDashboardKey(role: string | undefined): RoleDashboardKey | null {
  switch (role) {
    case USER_ROLES.TELECOM_USER: return "telecom";
    case USER_ROLES.ETL: return "etl";
    case USER_ROLES.NETWORK_AMC: return "network";
    case USER_ROLES.BIOMETRIC_AMC: return "biometric";
    default: return null;
  }
}

interface CountableIncident {
  status: string;
  priority: string;
  incidentType?: { name?: string | null } | null;
}

/** The incidents this team's dashboard looks at. */
export function incidentsFor<T extends CountableIncident>(spec: RoleDashboardSpec, incidents: T[] | undefined | null): T[] {
  const all = incidents ?? [];
  return spec.onlyType ? all.filter((i) => spec.onlyType?.(i.incidentType?.name)) : all;
}

/** The cards, the bars and the priority ring of one team's dashboard. `scoped` is what incidentsFor gave. */
export function buildRoleDashboard<T extends CountableIncident>(spec: RoleDashboardSpec, scoped: T[]) {
  const count = (status: string) => scoped.filter((i) => i.status === status).length;
  const cards = spec.cards.map((c) => ({ title: c.title, value: count(c.status), color: c.color, filterStatus: c.status }));
  const bars = spec.cards.map((c, n) => ({ name: c.bar, count: cards[n].value }));
  const open = scoped.filter((i) => spec.openStatuses.includes(i.status));
  const ring = [INCIDENT_PRIORITY.HIGH, INCIDENT_PRIORITY.MEDIUM, INCIDENT_PRIORITY.LOW]
    .map((p) => ({ name: p as string, value: open.filter((i) => i.priority === p).length }))
    .filter((d) => d.value > 0);
  return { cards, bars, ring };
}
