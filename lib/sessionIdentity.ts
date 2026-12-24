// lib/sessionIdentity.ts
//
// How IMS turns an IMS user row into the identity kept in the session, in ONE place, so the sign-in page (lib/auth.ts) and the intranet's IMS button (app/enter/route.ts) make exactly the same session.
// Exports: toSessionUser(row, loginShift), vendorSessionUser(account, loginShift), userToToken(user). No database and no framework here, so it is tested alone.

export interface SessionIdentityUser {
  id: string;
  name: string;
  ticketNo: string;
  role: string;
  emailSail: string | null;
  emailNic: string | null;
  sailPNo: string | null;
  departmentCode: number | undefined;
  loginShift: string;
  designation: string | null;
  department: string | undefined;
  mobileNo: string | null;
}

export interface ImsUserRowLike {
  id: string;
  name: string;
  ticketNo: string;
  role: string;
  emailId?: string | null;
  emailIdNic?: string | null;
  sailPNo?: string | null;
  designation?: string | null;
  contactNo?: string | null;
  department?: { code?: number; name?: string } | null;
}

export interface VendorAccountRowLike {
  id: string;
  display_name: string;
  login_id: string;
  role: string;
}

/** The identity NextAuth keeps for the person, from an IMS `users` row (with its department). */
export function toSessionUser(row: ImsUserRowLike, loginShift: string): SessionIdentityUser {
  return {
    id: row.id,
    name: row.name,
    ticketNo: row.ticketNo,
    role: row.role,
    emailSail: row.emailId ?? null,
    emailNic: row.emailIdNic ?? null,
    sailPNo: row.sailPNo ?? null,
    departmentCode: row.department?.code,
    loginShift,
    designation: row.designation ?? null,
    department: row.department?.name,
    mobileNo: row.contactNo ?? null,
  };
}

/**
 * The identity of a VENDOR's shared sign-in (a row of ims.vendor_accounts). The vendors are not DSP employees and have no department in the intranet; the fields that IMS's screens have always read for them keep the values they had
 * (department "C & IT (TECH)", designation "N/A"), so nothing in IMS that works today stops working.
 */
export function vendorSessionUser(account: VendorAccountRowLike, loginShift: string): SessionIdentityUser {
  return {
    id: account.id,
    name: account.display_name,
    ticketNo: account.login_id,
    role: account.role,
    emailSail: null,
    emailNic: null,
    sailPNo: null,
    departmentCode: 98540,
    loginShift,
    designation: "N/A",
    department: "C & IT (TECH)",
    mobileNo: null,
  };
}

/** The fields copied from the identity into the signed token (NextAuth's jwt callback does the same copy on a password sign-in). */
export function userToToken(user: SessionIdentityUser) {
  return {
    role: user.role,
    name: user.name,
    ticketNo: user.ticketNo,
    emailSail: user.emailSail,
    emailNic: user.emailNic,
    sailPNo: user.sailPNo,
    departmentCode: user.departmentCode,
    loginShift: user.loginShift,
    designation: user.designation,
    department: user.department,
    mobileNo: user.mobileNo,
  };
}
