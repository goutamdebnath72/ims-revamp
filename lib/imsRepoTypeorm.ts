// lib/imsRepoTypeorm.ts
//
// TypeORM implementations for user sync, IMS user lookup, vendor account lookup,
// and admin password-reset persistence. Strictly Oracle-portable (no raw SQL, no ILIKE,
// app-generated IDs via newId(), and dual Postgres/Oracle unique-constraint detection).

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { DateTime } from "luxon";
import { getDataSource, type ManagedDataSource } from "./db";
import type { IntranetEmployeeRecord } from "./db/employeeDirectoryPort";
import type { AuditEntryRow, DepartmentRow, IncidentRow, UserRow } from "./db/entities";
import { newId } from "./db/transformers";

export interface VendorAccountCompat {
  id: string;
  login_id: string;
  display_name: string;
  role: string;
  password_hash: string;
}

function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; errno?: unknown; driverError?: { code?: unknown; errorNum?: unknown } };
  const code = e.code ?? e.driverError?.code;
  const errorNum = e.errno ?? e.driverError?.errorNum;
  return code === "23505" || code === "P2002" || code === "ORA-00001" || errorNum === 1;
}

export function createImsUserRepository(getDb: () => Promise<ManagedDataSource>) {
  async function findImsUser(ticketNo: string): Promise<UserRow | null> {
    const { dataSource, entities } = await getDb();
    return dataSource.getRepository(entities.User).findOne({
      where: { ticketNo },
      relations: { department: true },
    });
  }

  async function findUserById(id: string): Promise<UserRow | null> {
    const { dataSource, entities } = await getDb();
    return dataSource.getRepository(entities.User).findOne({ where: { id } });
  }

  async function findUserBySailPNo(sailPNo: string): Promise<UserRow | null> {
    const normalized = String(sailPNo ?? "").trim();
    if (!normalized) return null;
    const { dataSource, entities } = await getDb();
    return dataSource
      .getRepository(entities.User)
      .createQueryBuilder("usr")
      .where("LOWER(usr.sailPNo) = LOWER(:sailPNo)", { sailPNo: normalized })
      .getOne();
  }

  async function findIncidentSummaryById(id: string): Promise<IncidentRow | null> {
    const { dataSource, entities } = await getDb();
    return dataSource.getRepository(entities.Incident).findOne({ where: { id } });
  }

  async function updateUserPassword(id: string, hashedPassword: string): Promise<void> {
    const { dataSource, entities } = await getDb();
    await dataSource.getRepository(entities.User).update(
      { id },
      {
        password: hashedPassword,
        passwordLastChanged: DateTime.utc().toJSDate(),
        updatedAt: DateTime.utc().toJSDate(),
      }
    );
  }

  async function createAuditLog(entry: {
    incidentId: string;
    author: string;
    action: string;
    comment: string;
  }): Promise<AuditEntryRow> {
    const { dataSource, entities } = await getDb();
    const auditRepo = dataSource.getRepository(entities.AuditEntry);
    return auditRepo.save(
      auditRepo.create({
        id: newId(),
        incidentId: entry.incidentId,
        timestamp: DateTime.utc().toJSDate(),
        author: entry.author,
        action: entry.action,
        comment: entry.comment,
        rating: null,
        isEdited: false,
        editedAt: null,
      })
    );
  }

  async function syncEmployee(row: IntranetEmployeeRecord): Promise<UserRow | null> {
    const { dataSource, entities } = await getDb();
    const deptRepo = dataSource.getRepository(entities.Department);
    const userRepo = dataSource.getRepository(entities.User);
    const ticketNo = String(row.ticketNo);

    // The department and the person are two independent reads: asked together, a sign-in waits for the slower one instead of both (each is a round trip to the database).
    const hasDepartment =
      row.departmentCode !== null && row.departmentCode !== undefined && Number.isInteger(Number(row.departmentCode));
    const [foundDepartment, existing] = await Promise.all([
      hasDepartment ? deptRepo.findOne({ where: { code: Number(row.departmentCode) } }) : Promise.resolve(null),
      findImsUser(ticketNo),
    ]);

    let departmentId: string | null = null;
    if (hasDepartment) {
      const code = Number(row.departmentCode);
      const name = String(row.departmentName ?? code);
      let dep: DepartmentRow | null = foundDepartment;
      if (dep) {
        if (dep.name !== name) {
          await deptRepo.update({ id: dep.id }, { name });
        }
      } else {
        try {
          dep = await deptRepo.save(
            deptRepo.create({ id: newId(), code, name, section: "N/A" })
          );
        } catch (err) {
          if (!isUniqueConstraintError(err)) throw err;
          dep = await deptRepo.findOne({ where: { code } });
        }
      }
      departmentId = dep?.id ?? null;
    }

    const profile = {
      name: String(row.name ?? ticketNo),
      designation: row.designation ?? null,
      contactNo: row.contactNo ?? null,
      emailId: row.email ?? null,
      role: row.imsRole ?? "standard",
      departmentId,
    };

    if (existing) {
      const changed = Object.fromEntries(
        Object.entries(profile).filter(
          ([key, value]) => ((existing as unknown as Record<string, unknown>)[key] ?? null) !== (value ?? null)
        )
      ) as Partial<UserRow>;
      if (Object.keys(changed).length === 0) return existing;
      changed.updatedAt = DateTime.utc().toJSDate();
      await userRepo.update({ ticketNo }, changed);
      return findImsUser(ticketNo);
    }

    const now = DateTime.utc().toJSDate();
    const newUserData = {
      id: newId(),
      ...profile,
      ticketNo,
      password: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
      sailPNo: row.sailPNo ?? null,
      essUserId: ticketNo,
      emailIdNic: null,
      passwordLastChanged: now,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await userRepo.save(userRepo.create(newUserData));
      return findImsUser(ticketNo);
    } catch (error) {
      const again = await findImsUser(ticketNo);
      if (again) return again;
      if (isUniqueConstraintError(error)) {
        await userRepo.save(
          userRepo.create({
            ...newUserData,
            id: newId(),
            sailPNo: null,
            essUserId: null,
          })
        );
        return findImsUser(ticketNo);
      }
      throw error;
    }
  }

  async function findVendorAccount(loginId: string): Promise<VendorAccountCompat | null> {
    const { dataSource, entities } = await getDb();
    const normalized = String(loginId).trim().toLowerCase();
    const row = await dataSource
      .getRepository(entities.VendorAccount)
      .createQueryBuilder("vendor")
      .where("LOWER(vendor.loginId) = :loginId", { loginId: normalized })
      .andWhere("vendor.active = :active", { active: 1 })
      .getOne();
    if (!row) return null;
    return {
      id: row.id,
      login_id: row.loginId,
      display_name: row.displayName,
      role: row.role,
      password_hash: row.passwordHash,
    };
  }

  return {
    findImsUser,
    findUserById,
    findUserBySailPNo,
    findIncidentSummaryById,
    updateUserPassword,
    createAuditLog,
    syncEmployee,
    findVendorAccount,
  };
}

export const defaultImsUserRepo = createImsUserRepository(() => getDataSource());
export const {
  findImsUser,
  findUserById,
  findUserBySailPNo,
  findIncidentSummaryById,
  updateUserPassword,
  createAuditLog,
  syncEmployee,
  findVendorAccount,
} = defaultImsUserRepo;
