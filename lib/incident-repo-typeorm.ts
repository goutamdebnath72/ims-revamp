// lib/incident-repo-typeorm.ts
//
// TypeORM implementation of the IMS incident repository.
// Written in TypeScript and strictly Oracle-portable (section 6 of docs/IMS_MODERNIZATION_PLAN.md):
// - Uses TypeORM repositories and QueryBuilder only (no hand-written SQL, no ILIKE, no jsonb/arrays).
// - Case-insensitive matching uses LOWER(...) = LOWER(...) / LOWER(...) LIKE LOWER(...).
// - All IDs created in application code via newId().

import { DateTime } from "luxon";
import type { DataSource, EntityManager, SelectQueryBuilder } from "typeorm";
import { getDataSource, getEmployeeDirectory, type ManagedDataSource } from "./db";
import type { EmployeeDirectoryPort, IntranetDepartmentRecord } from "./db/employeeDirectoryPort";
import type { AuditEntryRow, IncidentRow, IncidentTypeRow, ImsEntityBundle } from "./db/entities";
import { newId } from "./db/transformers";
import { isSystemIncident } from "./incident-helpers";
import { parsePriorities } from "./priority-filter";
import { livePeopleByTicket } from "./live-designation";
import { nameKey, pickHandlers, staffByNameOf, type Handlers, type TrailEntry } from "./incident-handlers";
import { firstChoiceToStore } from "./original-choice";
import { VENDOR_GATE_FROM } from "./troubleshooting";
import { VENDOR_ROLES } from "./vendor-wait";
import { FirstReplyRefused, firstReplyOf, firstReplyVerdict } from "./first-reply-race";
import { isSameSubmission, type Submission } from "./duplicate-incident";
import { BAMS_TYPE_NAMES_LOWER } from "./bams-type";
import { AUDIT_ACTIONS, INCIDENT_STATUS, INCIDENT_TYPES, TEAMS, USER_ROLES } from "./constants";
import { rangeColumn, shiftOfHour } from "./shift-day";

export interface SessionUserLike {
  id: string;
  name: string;
  role: string;
  ticketNo: string;
}

export interface IncidentListFilters {
  page?: string | number;
  limit?: string | number;
  status?: string;
  priority?: string;
  category?: string;
  incidentType?: string;
  department?: string;
  requestor?: string;
  incidentId?: string;
  startDate?: string;
  endDate?: string;
  shift?: string;
  /** The SP Admin only: the incidents with this team (the "Referred to you" card asks for "SP Admin", lib/sp-admin-referral.ts). */
  assignedTeam?: string;
}

export interface RepoDeps {
  getDb: () => Promise<ManagedDataSource>;
  getDirectory: () => EmployeeDirectoryPort;
}

function narrowStatus(asked: string[] | null, allowed: string[]): string[] {
  if (!asked) return allowed;
  const want = asked.map((w) => String(w).toLowerCase());
  return allowed.filter((a) => want.includes(a.toLowerCase()));
}

function filterByShift<T extends { shiftDate: Date }>(items: T[], shift?: string, ignoreValue = "any"): T[] {
  // A shift may arrive lower-cased (the search page lower-cases what it reads from the address).
  if (!shift || shift.toLowerCase() === ignoreValue.toLowerCase()) return items;
  const wanted = shift.toUpperCase();
  return items.filter((item) => {
    const shiftOfIncident = shiftOfHour(DateTime.fromJSDate(item.shiftDate).setZone("Asia/Kolkata").hour);
    return wanted === "A" || wanted === "B" || wanted === "C" ? shiftOfIncident === wanted : true;
  });
}

/** The two vendors see an incident only once the admin has referred it to them (an audit entry "Referred to Vendor", lib/troubleshooting.ts); incidents raised before the rule began stay visible as they were. */
function onlyReferredToVendor(qb: SelectQueryBuilder<IncidentRow>, entities: ImsEntityBundle): void {
  const referred = qb.subQuery().select("1").from(entities.AuditEntry, "referral").where("referral.incidentId = incident.id").andWhere("referral.action = :referralAction").getQuery();
  qb.andWhere(`(incident.reportedOn < :vendorGateFrom OR EXISTS ${referred})`, { vendorGateFrom: VENDOR_GATE_FROM, referralAction: AUDIT_ACTIONS.REFERRED_TO_VENDOR });
}

async function applyCategoryFilter(
  qb: SelectQueryBuilder<IncidentRow>,
  typeRepo: ReturnType<EntityManager["getRepository"]> | { find: (opts?: unknown) => Promise<IncidentTypeRow[]> },
  user: SessionUserLike | undefined,
  categoryFromFilter?: string
): Promise<void> {
  const allTypes = (await (typeRepo as { find: (opts?: unknown) => Promise<IncidentTypeRow[]> }).find({
    select: { name: true },
  })) as IncidentTypeRow[];
  const systemTypeNames = allTypes
    .filter((t) => isSystemIncident({ incidentType: { name: t.name } }))
    .map((t) => t.name);

  let effectiveCategory = categoryFromFilter;
  if (user?.role === USER_ROLES.ADMIN) {
    effectiveCategory = "general";
  }

  const normalized = effectiveCategory?.toLowerCase();
  if (normalized === "general") {
    if (systemTypeNames.length > 0) {
      qb.andWhere("incidentType.name NOT IN (:...systemTypeNames)", { systemTypeNames });
    }
  } else if (normalized === "system") {
    if (systemTypeNames.length > 0) {
      qb.andWhere("incidentType.name IN (:...systemTypeNames)", { systemTypeNames });
    } else {
      qb.andWhere("1 = 0");
    }
  }
}

async function loadFullIncident(
  manager: EntityManager,
  entities: ImsEntityBundle,
  incidentId: string
): Promise<IncidentRow | null> {
  const incident = await manager
    .getRepository(entities.Incident)
    .createQueryBuilder("incident")
    .leftJoinAndSelect("incident.requestor", "requestor")
    .leftJoinAndSelect("requestor.department", "department")
    .leftJoinAndSelect("incident.affectedUser", "affectedUser")
    .leftJoinAndSelect("incident.incidentType", "incidentType")
    .leftJoinAndSelect("incident.auditTrail", "auditTrail")
    .where("incident.id = :incidentId", { incidentId })
    .orderBy("auditTrail.timestamp", "ASC")
    .getOne();
  if (incident) await stampVendorAuthors(manager, entities, incident);
  return incident;
}

/** Only an incident that was referred to a vendor needs this: I put authorRole on the entries a vendor wrote, so the admin's form can wait for the vendor's word (lib/vendor-wait.ts). An entry carries only the author's name, so I look the role up by that name among the vendor accounts; one small read. */
async function stampVendorAuthors(manager: EntityManager, entities: ImsEntityBundle, incident: IncidentRow): Promise<void> {
  const trail = incident.auditTrail ?? [];
  if (!trail.some((e) => e.action === AUDIT_ACTIONS.REFERRED_TO_VENDOR)) return;
  const names = [...new Set(trail.map((e) => e.author?.trim()).filter(Boolean))] as string[];
  if (names.length === 0) return;
  // the two vendors are not in the staff table: their accounts are ims.vendor_accounts, and the name on an entry is the account's display name
  const people = await manager.getRepository(entities.VendorAccount).createQueryBuilder("account").select(["account.displayName", "account.role"]).where("LOWER(account.displayName) IN (:...names)", { names: names.map(nameKey) }).andWhere("account.role IN (:...roles)", { roles: [...VENDOR_ROLES] }).getMany();
  const vendors = new Map(people.map((p) => [nameKey(p.displayName), p.role]));
  for (const e of trail) {
    const role = vendors.get(nameKey(e.author));
    if (role) (e as { authorRole?: string | null }).authorRole = role;
  }
}

/** For the incidents of one page of the list: who took the call and who commented last (rules: lib/incident-handlers.ts). Two small queries for the whole page, never one per incident: the audit entries (only author and time), then the people who are not ordinary employees, by the names found. */
async function handlersOf(dataSource: DataSource, entities: ImsEntityBundle, incidentIds: string[], directory?: EmployeeDirectoryPort): Promise<Map<string, Handlers>> {
  const out = new Map<string, Handlers>();
  if (incidentIds.length === 0) return out;
  const entries = await dataSource.getRepository(entities.AuditEntry).createQueryBuilder("entry").select(["entry.incidentId", "entry.author", "entry.timestamp"]).where("entry.incidentId IN (:...incidentIds)", { incidentIds }).getMany();
  const names = [...new Set(entries.map((e) => e.author?.trim()).filter(Boolean))] as string[];
  let staffByName = new Map<string, string>();
  if (names.length > 0) {
    const people = await dataSource.getRepository(entities.User).createQueryBuilder("person").select(["person.name", "person.role"]).where("person.name IN (:...names)", { names }).getMany();
    // The roster keeps a withdrawn admin's line for ever, so he stays what he was on the incidents he handled (lib/incident-handlers.ts, staffByNameOf).
    const callTakers = (await directory?.listCallTakersByName?.(names.map(nameKey))) ?? [];
    staffByName = staffByNameOf(people, callTakers);
  }
  const byIncident = new Map<string, TrailEntry[]>();
  for (const e of entries) (byIncident.get(e.incidentId) ?? byIncident.set(e.incidentId, []).get(e.incidentId)!).push({ author: e.author, timestamp: e.timestamp });
  for (const id of incidentIds) out.set(id, pickHandlers(byIncident.get(id) ?? [], staffByName));
  return out;
}

/** The designations of some people as the database has them today: by ticket number (the requestor, the affected person) or by the name an audit entry carries (found among the IMS people first, then by their ticket number). Two small reads for the whole answer, never one per person. A person who is not found has no designation here, and the one stored at sign-in stays. */
interface LiveDesignations {
  ofTicket(ticketNo: string | null | undefined): string | null | undefined;
  ofName(name: string | null | undefined): string | null;
}
async function liveDesignations(dataSource: DataSource, entities: ImsEntityBundle, tickets: readonly (string | null | undefined)[], names: readonly (string | null | undefined)[], directory?: EmployeeDirectoryPort): Promise<LiveDesignations> {
  const none: LiveDesignations = { ofTicket: () => undefined, ofName: () => null };
  if (!directory) return none;
  const nameList = [...new Set(names.map((n) => String(n ?? "").trim()).filter(Boolean))];
  const ticketOfName = new Map<string, string>();
  // two independent reads, made together (the page's speed, my rule 2026-12-22): the tickets I already know go to the directory while the names are being turned into tickets; only the tickets the names add are asked for afterwards
  const peopleOfNames = nameList.length > 0 ? dataSource.getRepository(entities.User).createQueryBuilder("person").select(["person.name", "person.ticketNo"]).where("person.name IN (:...nameList)", { nameList }).getMany() : Promise.resolve([]);
  const [people, known] = await Promise.all([peopleOfNames, livePeopleByTicket(tickets, directory)]);
  for (const p of people) ticketOfName.set(nameKey(p.name), String(p.ticketNo));
  const asked = new Set(tickets.map((t) => String(t ?? "").trim()).filter(Boolean));
  const more = [...ticketOfName.values()].filter((t) => !asked.has(t));
  const found = more.length > 0 ? new Map([...known, ...(await livePeopleByTicket(more, directory))]) : known;
  return {
    ofTicket: (t) => (t && found.has(String(t)) ? found.get(String(t))!.designation : undefined),
    ofName: (n) => {
      const t = ticketOfName.get(nameKey(n));
      return t && found.has(t) ? found.get(t)!.designation : null;
    },
  };
}

/** The person with today's designation, or as he was when nothing newer is known. */
function withLiveDesignation<T extends { ticketNo?: string | null; designation?: string | null }>(person: T | null | undefined, live: LiveDesignations): T | null | undefined {
  if (!person) return person;
  const now = live.ofTicket(person.ticketNo);
  return now === undefined ? person : { ...person, designation: now };
}

export function createIncidentRepository(deps: RepoDeps) {
  async function getAllIncidents(filters: IncidentListFilters = {}, user?: SessionUserLike) {
    const {
      page = 1,
      limit = "20",
      status,
      priority,
      category,
      incidentType,
      department,
      requestor,
      incidentId,
      startDate,
      endDate,
      shift,
      assignedTeam,
    } = filters;

    // The page and the limit come from the address: a missing, negative or non-numeric value must not produce a negative offset or an empty page by accident.
    const parsedPage = parseInt(String(page), 10);
    const pageNum = Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;
    const parsedLimit = parseInt(String(limit), 10);
    const limitNum = Number.isNaN(parsedLimit) || parsedLimit < 1 ? 20 : Math.min(parsedLimit, 200);

    const { dataSource, entities } = await deps.getDb();
    const incidentRepo = dataSource.getRepository(entities.Incident);
    const typeRepo = dataSource.getRepository(entities.IncidentType);

    const qb = incidentRepo
      .createQueryBuilder("incident")
      .innerJoin("incident.incidentType", "incidentType")
      .innerJoin("incident.requestor", "requestor")
      .leftJoin("incident.affectedUser", "affectedUser")
      .leftJoin("requestor.department", "department");

    await applyCategoryFilter(qb, typeRepo, user, category);

    let roleForcedType = false;
    let roleStatuses: string[] | null = null;

    if (user?.role === USER_ROLES.STANDARD) {
      // an employee's own incidents: the ones they raised, and the ones raised on their behalf (lib/on-behalf.ts)
      qb.andWhere("(requestor.ticketNo = :ticketNo OR affectedUser.ticketNo = :ticketNo OR incident.affectedTicketNo = :ticketNo)", { ticketNo: user.ticketNo });
    } else if (user?.role === USER_ROLES.TELECOM_USER) {
      roleForcedType = true;
      qb.andWhere("LOWER(incidentType.name) = LOWER(:roleTypeName)", {
        roleTypeName: INCIDENT_TYPES.NETWORK,
      });
      qb.andWhere("incident.assignedTeam = :assignedTeam", { assignedTeam: TEAMS.TELECOM });
      roleStatuses = [
        INCIDENT_STATUS.PENDING_TELECOM_ACTION,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ];
    } else if (user?.role === USER_ROLES.ETL) {
      roleForcedType = true;
      qb.andWhere("LOWER(incidentType.name) = LOWER(:roleTypeName)", {
        roleTypeName: INCIDENT_TYPES.PC_PERIPHERALS,
      });
      roleStatuses = [
        INCIDENT_STATUS.PENDING_ETL,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ];
    } else if (user?.role === USER_ROLES.NETWORK_AMC) {
      roleForcedType = true;
      onlyReferredToVendor(qb, entities);
      qb.andWhere("LOWER(incidentType.name) = LOWER(:roleTypeName)", {
        roleTypeName: INCIDENT_TYPES.NETWORK,
      });
      roleStatuses = [
        INCIDENT_STATUS.PROCESSED,
        INCIDENT_STATUS.PENDING_TELECOM_ACTION,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ];
    } else if (user?.role === USER_ROLES.BIOMETRIC_AMC) {
      roleForcedType = true;
      onlyReferredToVendor(qb, entities);
      qb.andWhere("LOWER(incidentType.name) IN (:...roleTypeNames)", {
        roleTypeNames: [...BAMS_TYPE_NAMES_LOWER],
      });
      roleStatuses = [
        INCIDENT_STATUS.PROCESSED,
        INCIDENT_STATUS.RESOLVED,
        INCIDENT_STATUS.CLOSED,
      ];
    } else {
      if (department && department !== "any") {
        qb.andWhere("department.name = :deptName", { deptName: department });
      }
      if (requestor) {
        const pattern = `%${requestor.toLowerCase()}%`;
        qb.andWhere(
          "(LOWER(requestor.name) LIKE :reqPattern OR LOWER(requestor.ticketNo) LIKE :reqPattern OR LOWER(requestor.sailPNo) LIKE :reqPattern)",
          { reqPattern: pattern }
        );
      }
    }

    if (assignedTeam && user?.role === USER_ROLES.SYS_ADMIN) {
      qb.andWhere("incident.assignedTeam = :wantedTeam", { wantedTeam: assignedTeam });
    }

    if (incidentId) {
      qb.andWhere("LOWER(incident.id) LIKE :incidentIdPattern", {
        incidentIdPattern: `%${incidentId.toLowerCase()}%`,
      });
    }

    const isAMC =
      user?.role === USER_ROLES.NETWORK_AMC || user?.role === USER_ROLES.BIOMETRIC_AMC;

    let askedStatuses: string[] | null = null;
    if (status && status !== "any") {
      if (status.includes(",")) {
        askedStatuses = status.split(",").map((s) => s.trim());
      } else if (status === "open") {
        askedStatuses = isAMC
          ? [INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.PENDING_TELECOM_ACTION]
          : [
              INCIDENT_STATUS.NEW,
              INCIDENT_STATUS.PROCESSED,
              INCIDENT_STATUS.PENDING_TELECOM_ACTION,
              INCIDENT_STATUS.PENDING_ETL,
            ];
      } else {
        askedStatuses = [status];
      }
    } else if (isAMC) {
      askedStatuses = [INCIDENT_STATUS.PROCESSED, INCIDENT_STATUS.PENDING_TELECOM_ACTION];
    }

    const effectiveStatuses = roleStatuses
      ? narrowStatus(askedStatuses, roleStatuses)
      : askedStatuses;

    if (effectiveStatuses !== null) {
      if (effectiveStatuses.length === 0) {
        return {
          incidents: [],
          currentPage: pageNum,
          totalPages: 0,
          totalIncidents: 0,
        };
      }
      qb.andWhere("LOWER(incident.status) IN (:...lowerStatuses)", {
        lowerStatuses: effectiveStatuses.map((s) => s.toLowerCase()),
      });
    }

    // several priorities may be asked for at once ("high,low"): lib/priority-filter.ts reads the list
    const priorities = parsePriorities(priority);
    if (priorities.length > 0) {
      qb.andWhere("LOWER(incident.priority) IN (:...priorities)", { priorities });
    }

    if (incidentType && incidentType !== "any" && !roleForcedType) {
      qb.andWhere("LOWER(incidentType.name) = LOWER(:filterTypeName)", {
        filterTypeName: incidentType,
      });
    }

    if (startDate && endDate) {
      const column = rangeColumn(shift, "any");
      qb.andWhere(`${column} >= :startDate AND ${column} <= :endDate`, {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    }

    const allIncidentsForRange = await qb
      .select(["incident.id", "incident.shiftDate", "incident.reportedOn"])
      .orderBy("incident.reportedOn", "DESC")
      .getMany();

    const incidentsFilteredByShift = filterByShift(allIncidentsForRange, shift, "any");
    const totalIncidents = incidentsFilteredByShift.length;
    const totalPages = limitNum > 0 ? Math.ceil(totalIncidents / limitNum) : 1;
    const skip = (pageNum - 1) * limitNum;

    const paginatedIds = incidentsFilteredByShift
      .slice(skip, skip + limitNum)
      .map((incident) => incident.id);

    const paginatedIncidents =
      paginatedIds.length > 0
        ? await incidentRepo
            .createQueryBuilder("incident")
            .leftJoinAndSelect("incident.requestor", "requestor")
            .leftJoinAndSelect("requestor.department", "department")
            .leftJoinAndSelect("incident.affectedUser", "affectedUser")
            .leftJoinAndSelect("affectedUser.department", "affectedDepartment")
            .leftJoinAndSelect("incident.incidentType", "incidentType")
            .where("incident.id IN (:...paginatedIds)", { paginatedIds })
            .orderBy("incident.reportedOn", "DESC")
            .getMany()
        : [];

    const handlers = await handlersOf(dataSource, entities, paginatedIds, deps.getDirectory());
    // every name on the page gets the designation the database has TODAY (lib/live-designation.ts), in one more read for the whole page
    const live = await liveDesignations(
      dataSource,
      entities,
      paginatedIncidents.flatMap((row) => [row.requestor?.ticketNo, row.affectedUser?.ticketNo]),
      paginatedIds.flatMap((id) => [handlers.get(id)?.receivedBy, handlers.get(id)?.lastCommentBy]),
      deps.getDirectory(),
    );
    const withHandlers = paginatedIncidents.map((row) => ({
      ...row,
      requestor: withLiveDesignation(row.requestor, live),
      affectedUser: withLiveDesignation(row.affectedUser, live),
      receivedBy: handlers.get(row.id)?.receivedBy ?? null,
      lastCommentBy: handlers.get(row.id)?.lastCommentBy ?? null,
      receivedByDesignation: live.ofName(handlers.get(row.id)?.receivedBy),
      lastCommentByDesignation: live.ofName(handlers.get(row.id)?.lastCommentBy),
    }));

    return {
      incidents: withHandlers,
      currentPage: pageNum,
      totalPages,
      totalIncidents,
    };
  }

  async function createIncident(
    incidentData: {
      id: string;
      reportedOn: Date;
      shiftDate: Date;
      jobTitle: string;
      description: string;
      priority: string;
      location?: string | null;
      ipAddress?: string | null;
      jobFrom?: string | null;
      contactNo?: string | null;
      areaPax?: string | null;
      affectedTicketNo?: string | null;
      affectedUserId?: string | null;
      incidentType: string;
    },
    userFromSession: SessionUserLike
  ): Promise<IncidentRow> {
    const { dataSource, entities } = await deps.getDb();
    const typeRepo = dataSource.getRepository(entities.IncidentType);
    const incidentRepo = dataSource.getRepository(entities.Incident);

    const incidentType = await typeRepo.findOne({
      where: { name: incidentData.incidentType },
    });
    if (!incidentType) {
      throw new Error(`Incident type "${incidentData.incidentType}" not found.`);
    }

    const created = incidentRepo.create({
      id: incidentData.id,
      reportedOn: incidentData.reportedOn,
      shiftDate: incidentData.shiftDate,
      jobTitle: incidentData.jobTitle,
      description: incidentData.description,
      priority: incidentData.priority,
      status: "New",
      location: incidentData.location ?? null,
      ipAddress: incidentData.ipAddress ?? null,
      jobFrom: incidentData.jobFrom ?? null,
      contactNo: incidentData.contactNo ?? null,
      areaPax: incidentData.areaPax ?? null,
      affectedTicketNo: incidentData.affectedTicketNo ?? null,
      requestorId: userFromSession.id,
      incidentTypeId: incidentType.id,
      originalType: incidentType.name,
      originalPriority: incidentData.priority,
      assignedTeam: "C&IT",
      telecomTasks: [],
      etlTasks: [],
      isTypeLocked: null,
      isPriorityLocked: null,
      rating: null,
      affectedUserId: incidentData.affectedUserId ?? null,
    });

    return incidentRepo.save(created);
  }

  /** The incident this person raised since `since` that is the very same submission (lib/duplicate-incident.ts), or null. The route hands the first one back instead of making a second. */
  async function findRecentDuplicate(requestorId: string, since: Date, submission: Submission): Promise<IncidentRow | null> {
    const { dataSource, entities } = await deps.getDb();
    const rows = await dataSource
      .getRepository(entities.Incident)
      .createQueryBuilder("incident")
      .leftJoinAndSelect("incident.incidentType", "incidentType")
      .where("incident.requestorId = :requestorId", { requestorId })
      .andWhere("incident.reportedOn >= :since", { since })
      .orderBy("incident.reportedOn", "ASC")
      .getMany();
    return (
      rows.find((r) =>
        isSameSubmission(submission, {
          incidentType: r.incidentType?.name,
          jobTitle: r.jobTitle,
          description: r.description,
          location: r.location,
          contactNo: r.contactNo,
          priority: r.priority,
          affectedTicketNo: r.affectedTicketNo,
          jobFrom: r.jobFrom,
        }),
      ) ?? null
    );
  }

  /** An incident loaded for the incident page (or just saved), with today's designation on the requestor, the affected person and every author of the thread (lib/live-designation.ts). Plain data for the answer; not for updating. */
  async function withDesignations<T extends { requestor?: IncidentRow["requestor"]; affectedUser?: IncidentRow["affectedUser"]; auditTrail?: AuditEntryRow[] } | null>(incident: T): Promise<T> {
    if (!incident) return incident;
    const { dataSource, entities } = await deps.getDb();
    const trail = incident.auditTrail ?? [];
    const live = await liveDesignations(dataSource, entities, [incident.requestor?.ticketNo, incident.affectedUser?.ticketNo], trail.map((e) => e.author), deps.getDirectory());
    return {
      ...incident,
      requestor: withLiveDesignation(incident.requestor, live),
      affectedUser: withLiveDesignation(incident.affectedUser, live),
      auditTrail: trail.map((e) => ({ ...e, authorDesignation: live.ofName(e.author) })),
    } as T;
  }

  async function getIncidentById(incidentId: string): Promise<IncidentRow | null> {
    const { dataSource, entities } = await deps.getDb();
    return loadFullIncident(dataSource.manager, entities, incidentId);
  }

  /** ONLY WHO AN INCIDENT BELONGS TO (the id, the status and the tickets of the person who raised it and of the person it was raised for), one small read with no trail and no designations (my rule, 2026-12-22). For the answers that need to know no more than "may this
   *  person see it?" (the pictures: lib/incident-access.ts canViewImages), so they do not load the whole incident a second time. */
  async function getIncidentOwners(incidentId: string): Promise<IncidentRow | null> {
    const { dataSource, entities } = await deps.getDb();
    return dataSource
      .getRepository(entities.Incident)
      .createQueryBuilder("incident")
      .leftJoin("incident.requestor", "requestor")
      .leftJoin("incident.affectedUser", "affectedUser")
      .select(["incident.id", "incident.status", "incident.affectedTicketNo", "requestor.ticketNo", "affectedUser.ticketNo"])
      .where("incident.id = :incidentId", { incidentId })
      .getOne();
  }

  async function updateIncident(
    incidentId: string,
    updatedData: {
      action?: string;
      status?: string;
      assignedTeam?: string;
      telecomTasks?: string[];
      newType?: string;
      newPriority?: string;
      rating?: number | string | null;
      comment?: string;
      /** why it is being closed (lib/closing-rules.ts): written into the audit entry */
      closingReason?: string | null;
      /** The admin was filling the first-reply form: if somebody else's first reply is already there, the more senior of the two stands (lib/first-reply-race.ts). */
      firstReply?: boolean;
    },
    user: SessionUserLike
  ): Promise<IncidentRow | null> {
    const { dataSource, entities } = await deps.getDb();

    return dataSource.transaction(async (manager) => {
      const incidentRepo = manager.getRepository(entities.Incident);
      const typeRepo = manager.getRepository(entities.IncidentType);
      const auditRepo = manager.getRepository(entities.AuditEntry);

      // Everyone who updates this incident waits here for the one before them: what follows is read and written by one person at a time, so two people answering at once can never both pass the same check.
      await incidentRepo.createQueryBuilder("locked").setLock("pessimistic_write").where("locked.id = :id", { id: incidentId }).getOne();

      const existingIncident = await incidentRepo.findOne({
        where: { id: incidentId },
        relations: { incidentType: true },
      });
      if (!existingIncident || !existingIncident.incidentType) {
        throw new Error("Incident not found to update.");
      }

      // Two first replies to the same incident: the more senior person's stands, the junior's is deleted; an equal or more junior later one is refused (lib/first-reply-race.ts).
      if (updatedData.firstReply) {
        const trail = await auditRepo.find({ where: { incidentId } });
        const held = firstReplyOf(trail);
        if (held) {
          const live = await liveDesignations(dataSource, entities, [user.ticketNo], [held.author], deps.getDirectory());
          const verdict = firstReplyVerdict({ marked: true, trail, sender: { name: user.name, designation: live.ofTicket(user.ticketNo) }, holder: { designation: live.ofName(held.author) }, now: new Date() });
          if (verdict.kind === "refuse") throw new FirstReplyRefused(verdict.message);
          if (verdict.kind === "replace") await auditRepo.delete({ id: verdict.entryId });
        }
      }

      if (updatedData.action === "UNLOCK_TYPE") {
        await incidentRepo.update({ id: incidentId }, { isTypeLocked: false });
        await auditRepo.save(
          auditRepo.create({
            id: newId(),
            incidentId,
            timestamp: DateTime.now().toJSDate(),
            author: user.name,
            action: "Type Unlocked",
            comment: "Incident type unlocked for re-assessment.",
            rating: null,
            isEdited: false,
            editedAt: null,
          })
        );
        return loadFullIncident(manager, entities, incidentId);
      }

      const dataToUpdate: Partial<IncidentRow> = {};
      const auditActionDescription: string[] = [];
      let actionText = updatedData.action || "Action Taken";

      if (updatedData.status && updatedData.status !== existingIncident.status) {
        dataToUpdate.status = updatedData.status;
      }
      if (updatedData.assignedTeam) {
        dataToUpdate.assignedTeam = updatedData.assignedTeam;
      }
      if (updatedData.telecomTasks) {
        dataToUpdate.telecomTasks = updatedData.telecomTasks;
      }

      if (
        updatedData.status === INCIDENT_STATUS.PROCESSED &&
        (existingIncident.status === INCIDENT_STATUS.RESOLVED || existingIncident.status === INCIDENT_STATUS.CLOSED)
      ) {
        dataToUpdate.isTypeLocked = false;
        dataToUpdate.isPriorityLocked = false;
      }

      const typeChanged =
        Boolean(updatedData.newType) &&
        updatedData.newType !== existingIncident.incidentType.name &&
        !existingIncident.isTypeLocked;

      if (typeChanged && updatedData.newType) {
        const incidentType = await typeRepo.findOne({
          where: { name: updatedData.newType },
        });
        if (incidentType) {
          if (!existingIncident.originalType) {
            const earlierCorrections = await auditRepo
              .createQueryBuilder("entry")
              .where("entry.incidentId = :incidentId", { incidentId })
              .andWhere("entry.comment LIKE :pattern", {
                pattern: "%Incident Type changed%",
              })
              .getCount();
            const keep = firstChoiceToStore({
              stored: existingIncident.originalType,
              current: existingIncident.incidentType.name,
              earlierCorrections,
            });
            if (keep) dataToUpdate.originalType = keep;
          }
          dataToUpdate.incidentTypeId = incidentType.id;
          dataToUpdate.isTypeLocked = true;
          auditActionDescription.push(
            `Incident Type changed from "${existingIncident.incidentType.name}" to "${updatedData.newType}".`
          );
          actionText = "Incident Type Changed";
        }
      }

      const priorityChanged =
        Boolean(updatedData.newPriority) &&
        updatedData.newPriority !== existingIncident.priority &&
        !existingIncident.isPriorityLocked;

      if (priorityChanged && updatedData.newPriority) {
        if (!existingIncident.originalPriority) {
          const earlierCorrections = await auditRepo
            .createQueryBuilder("entry")
            .where("entry.incidentId = :incidentId", { incidentId })
            .andWhere("entry.comment LIKE :pattern", {
              pattern: "%Priority changed%",
            })
            .getCount();
          const keep = firstChoiceToStore({
            stored: existingIncident.originalPriority,
            current: existingIncident.priority,
            earlierCorrections,
          });
          if (keep) dataToUpdate.originalPriority = keep;
        }
        dataToUpdate.priority = updatedData.newPriority;
        dataToUpdate.isPriorityLocked = true;
        auditActionDescription.push(
          `Priority changed from "${existingIncident.priority}" to "${updatedData.newPriority}".`
        );
        actionText = typeChanged ? "Details Updated" : "Priority Changed";
      }

      if (updatedData.status === "Resolved") {
        actionText = "Resolved";
      } else if (updatedData.status === "Closed") {
        actionText = "Closed";
        // the reason chosen for the closing used to be dropped; it is part of the record now
        if (updatedData.closingReason) auditActionDescription.push(`Closing reason: ${updatedData.closingReason}`);
      }

      if (updatedData.rating !== undefined && updatedData.rating !== null) {
        dataToUpdate.rating = parseInt(String(updatedData.rating), 10);
      } else if (updatedData.rating === null) {
        dataToUpdate.rating = null;
      }

      if (Object.keys(dataToUpdate).length > 0) {
        await incidentRepo.update({ id: incidentId }, dataToUpdate);
      }

      const finalComment = [...auditActionDescription, updatedData.comment]
        .filter(Boolean)
        .join("\n---\n");

      await auditRepo.save(
        auditRepo.create({
          id: newId(),
          incidentId,
          timestamp: DateTime.now().toJSDate(),
          author: user.name,
          action: actionText,
          comment: finalComment,
          rating: "rating" in dataToUpdate ? (dataToUpdate.rating ?? null) : null,
          isEdited: false,
          editedAt: null,
        })
      );

      return loadFullIncident(manager, entities, incidentId);
    });
  }

  async function editAuditComment(entryId: string, newComment: string): Promise<AuditEntryRow | null> {
    const { dataSource, entities } = await deps.getDb();
    const auditRepo = dataSource.getRepository(entities.AuditEntry);
    const editedAt = DateTime.now().toJSDate();
    await auditRepo.update({ id: entryId }, { comment: newComment, isEdited: true, editedAt });
    return auditRepo.findOne({ where: { id: entryId } });
  }

  /** Takes a corrected report back (my rule, 2026-12-18): its words are ERASED, not kept. What stays is an empty line with the action "Report: Withdrawn", only so that the one correction of the round cannot be used twice; the screen does not list it. */
  async function withdrawReport(entryId: string): Promise<void> {
    const { dataSource, entities } = await deps.getDb();
    await dataSource.getRepository(entities.AuditEntry).update({ id: entryId }, { action: AUDIT_ACTIONS.REPORT_WITHDRAWN, comment: "" });
  }

  async function getAllIncidentTypes(): Promise<IncidentTypeRow[]> {
    const { dataSource, entities } = await deps.getDb();
    return dataSource.getRepository(entities.IncidentType).find({
      order: { name: "ASC" },
    });
  }

  async function getAllDepartments(): Promise<IntranetDepartmentRecord[]> {
    return deps.getDirectory().listDepartments();
  }

  async function getFilteredIncidents(
    applyBase: (qb: SelectQueryBuilder<IncidentRow>) => void | Promise<void>,
    filters: { startDate?: string; endDate?: string; shift?: string }
  ): Promise<IncidentRow[]> {
    const { dataSource, entities } = await deps.getDb();
    const qb = dataSource
      .getRepository(entities.Incident)
      .createQueryBuilder("incident")
      .leftJoinAndSelect("incident.requestor", "requestor")
      .leftJoinAndSelect("requestor.department", "department")
      .leftJoinAndSelect("incident.incidentType", "incidentType");

    await applyBase(qb);

    if (filters.startDate && filters.endDate) {
      const column = rangeColumn(filters.shift, "All");
      qb.andWhere(`${column} >= :startDate AND ${column} <= :endDate`, {
        startDate: new Date(filters.startDate),
        endDate: new Date(filters.endDate),
      });
    }

    const incidents = await qb.orderBy("incident.reportedOn", "DESC").getMany();
    return filterByShift(incidents, filters.shift, "All");
  }

  async function getTelecomIncidents(filters: { startDate?: string; endDate?: string; shift?: string }) {
    return getFilteredIncidents((qb) => {
      qb.andWhere("LOWER(incidentType.name) = LOWER(:typeName)", {
        typeName: INCIDENT_TYPES.NETWORK,
      });
      qb.andWhere("incident.assignedTeam = :assignedTeam", { assignedTeam: TEAMS.TELECOM });
      qb.andWhere("incident.status IN (:...statuses)", {
        statuses: [
          INCIDENT_STATUS.PENDING_TELECOM_ACTION,
          INCIDENT_STATUS.RESOLVED,
          INCIDENT_STATUS.CLOSED,
        ],
      });
    }, filters);
  }

  async function getEtlIncidents(filters: { startDate?: string; endDate?: string; shift?: string }) {
    return getFilteredIncidents((qb) => {
      qb.andWhere("LOWER(incidentType.name) = LOWER(:typeName)", {
        typeName: INCIDENT_TYPES.PC_PERIPHERALS,
      });
      qb.andWhere("incident.status IN (:...statuses)", {
        statuses: [
          INCIDENT_STATUS.PENDING_ETL,
          INCIDENT_STATUS.RESOLVED,
          INCIDENT_STATUS.CLOSED,
        ],
      });
    }, filters);
  }

  async function getNetworkAMCIncidents(filters: { startDate?: string; endDate?: string; shift?: string }) {
    const { entities } = await deps.getDb();
    return getFilteredIncidents((qb) => {
      onlyReferredToVendor(qb, entities);
      qb.andWhere("LOWER(incidentType.name) = LOWER(:typeName)", {
        typeName: INCIDENT_TYPES.NETWORK,
      });
      qb.andWhere("incident.status IN (:...statuses)", {
        statuses: [
          INCIDENT_STATUS.PROCESSED,
          INCIDENT_STATUS.PENDING_TELECOM_ACTION,
          INCIDENT_STATUS.RESOLVED,
          INCIDENT_STATUS.CLOSED,
        ],
      });
    }, filters);
  }

  async function getAdminDashboardIncidents(
    filters: { startDate?: string; endDate?: string; shift?: string; category?: string },
    user: SessionUserLike
  ) {
    const { dataSource, entities } = await deps.getDb();
    const typeRepo = dataSource.getRepository(entities.IncidentType);
    return getFilteredIncidents(async (qb) => {
      await applyCategoryFilter(qb, typeRepo, user, filters.category);
    }, filters);
  }

  return {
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
  };
}

const defaultRepo = createIncidentRepository({
  getDb: () => getDataSource(),
  getDirectory: () => getEmployeeDirectory(),
});

export const {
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
} = defaultRepo;
